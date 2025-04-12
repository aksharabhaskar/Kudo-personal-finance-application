import os
import json
import base64
import re
from datetime import datetime, timedelta

from flask import Blueprint, redirect, url_for, session, request, jsonify
from sqlmodel import Session as DBSession, select
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from google.auth.exceptions import RefreshError
from google.auth.transport.requests import Request

from src.models import UserCredentials, Transaction, Receiver
from src.db import engine

email_bp = Blueprint("email", __name__)

# OAuth 2.0 config
os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1"  # For testing only
SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"]
CREDENTIALS_FILE_PATH = "/home/ubuntu/Projects/Techtank/server/credentials.json"


@email_bp.route("/")
def index():
    return '<a href="/email/authorize">Login with Google</a>'


@email_bp.route("/authorize")
def authorize():
    print(">>> Starting authorization flow")

    # Clear all existing UserCredentials from DB
    with DBSession(engine) as db:
        existing_creds = db.exec(select(UserCredentials)).all()
        print(f">>> Found {len(existing_creds)} existing creds in DB. Deleting.")
        for cred in existing_creds:
            db.delete(cred)
        db.commit()

    # Start OAuth flow
    flow = Flow.from_client_secrets_file(
        CREDENTIALS_FILE_PATH,
        scopes=SCOPES,
        redirect_uri=url_for("email.oauth2callback", _external=True),
    )
    auth_url, state = flow.authorization_url(
        access_type="offline", include_granted_scopes="true"
    )
    session["state"] = state
    print(f">>> Auth URL generated: {auth_url}")
    return redirect(auth_url)


@email_bp.route("/oauth2callback")
def oauth2callback():
    print(">>> In oauth2callback")
    state = session.get("state")
    print(">>> Session state:", state)

    flow = Flow.from_client_secrets_file(
        CREDENTIALS_FILE_PATH,
        scopes=SCOPES,
        state=state,
        redirect_uri=url_for("email.oauth2callback", _external=True),
    )
    flow.fetch_token(authorization_response=request.url)

    creds = flow.credentials
    service = build("gmail", "v1", credentials=creds)

    profile = service.users().getProfile(userId="me").execute()
    user_email = profile["emailAddress"]
    print(f">>> Authorized for email: {user_email}")

    creds_dict = {
        "token": creds.token,
        "refresh_token": creds.refresh_token,
        "token_uri": creds.token_uri,
        "client_id": creds.client_id,
        "client_secret": creds.client_secret,
        "scopes": creds.scopes,
    }

    print(">>> Saving credentials to DB:", creds_dict)

    with DBSession(engine) as db:
        existing = db.exec(
            select(UserCredentials).where(UserCredentials.email == user_email)
        ).first()
        if existing:
            print(">>> Existing creds found, deleting old.")
            db.delete(existing)

        db.add(
            UserCredentials(email=user_email, credentials_json=json.dumps(creds_dict))
        )
        db.commit()
        print(">>> Credentials saved.")

    session["email"] = user_email
    print(">>> Session email set to:", session["email"])
    return redirect(url_for("email.completed"))


@email_bp.route("/completed")
def completed():
    return """<html><head><script>setTimeout(() => window.close(), 1000);</script></head><body>Authorization completed! You may close this page now.</body></html>"""


def decode_email_body(body_data):
    if body_data:
        decoded_bytes = base64.urlsafe_b64decode(body_data.encode("utf-8"))
        return decoded_bytes.decode("utf-8", errors="ignore")
    return ""


def extract_field(headers, field_name):
    for header in headers:
        if header["name"].lower() == field_name.lower():
            return header["value"]
    return None


def parse_transaction_from_email(
    email, subject_filter="UPI TXN", target_sender="alerts@hdfcbank.net"
):
    headers = email.get("payload", {}).get("headers", [])
    parts = email.get("payload", {}).get("parts", [])
    body_data = parts[0]["body"].get("data") if parts else None
    body_text = decode_email_body(body_data)

    subject = extract_field(headers, "Subject") or ""
    sender = extract_field(headers, "From") or ""
    date_header = extract_field(headers, "Date")

    print(">>> Parsing email with subject:", subject)
    print(">>> From:", sender)

    if subject_filter.lower() not in subject.lower():
        print(">>> Skipping email: Subject does not match filter.")
        return None

    if target_sender and target_sender.lower() not in sender.lower():
        print(">>> Skipping email: Sender does not match filter.")
        return None

    amount_match = re.search(r"Rs[.\s]*([\d,]+\.\d{2})", body_text, re.IGNORECASE)
    vpa_match = re.search(r"to\s+vpa\s+([a-zA-Z0-9@._-]+)", body_text, re.IGNORECASE)
    receiver_match = re.search(
        r"to\s+vpa\s+[a-zA-Z0-9@._-]+\s+([a-zA-Z\s]+?)\s+on\b",
        body_text,
        re.IGNORECASE,
    )

    if date_header:
        try:
            date_obj = datetime.strptime(date_header, "%a, %d %b %Y %H:%M:%S %z")
            date_str = date_obj.strftime("%Y-%m-%d")
        except Exception:
            date_str = datetime.now().strftime("%Y-%m-%d")
    else:
        date_str = datetime.now().strftime("%Y-%m-%d")

    amount = int(float(amount_match.group(1).replace(",", ""))) if amount_match else 0
    vpa = vpa_match.group(1) if vpa_match else "unknown_vpa"
    receivertext = (
        receiver_match.group(1).strip() if receiver_match else "unknown_receiver"
    )

    transaction_dict = {
        "amount": amount,
        "vpa": vpa,
        "date": date_str,
        "name": receivertext,
    }
    print(">>> Parsed transaction:", transaction_dict)
    return transaction_dict


def list_all_matching_messages(service, user_id="me", query=None):
    all_messages = []
    next_page_token = None

    while True:
        response = (
            service.users()
            .messages()
            .list(
                userId=user_id,
                q=query,
                pageToken=next_page_token,
                maxResults=10,
            )
            .execute()
        )

        messages = response.get("messages", [])
        all_messages.extend(messages)

        next_page_token = response.get("nextPageToken")
        if not next_page_token:
            break

    print(f">>> Total matching messages found: {len(all_messages)}")
    return all_messages


@email_bp.route("/get_emails")
def get_emails():
    query_val = request.args.get("email")
    user_email = query_val if query_val is not None else session.get("email")

    print(">>> get_emails route hit")
    print(">>> user_email:", user_email)
    print(">>> session.get('email'):", session.get("email"))

    if not user_email:
        return (
            "403 Not Authorized: Missing email. Please <a href='/email/authorize' target='_blank'>authorize</a> first.",
            403,
        )

    with DBSession(engine) as db:
        user_creds = db.exec(
            select(UserCredentials).where(UserCredentials.email == user_email)
        ).first()

        if not user_creds:
            print(">>> No credentials found in DB for user:", user_email)
            return (
                "403 Not Authorized: No credentials found. Please <a href='/email/authorize' target='_blank'>authorize</a> first.",
                403,
            )

        try:
            creds_data = json.loads(user_creds.credentials_json)
            print(">>> Loaded creds from DB:", creds_data)

            creds = Credentials(**creds_data)

            if not creds.valid:
                print(">>> Credentials not valid.")
                if creds.refresh_token:
                    print(">>> Refreshing credentials...")
                    creds.refresh(Request())

                    user_creds.credentials_json = json.dumps(
                        {
                            "token": creds.token,
                            "refresh_token": creds.refresh_token,
                            "token_uri": creds.token_uri,
                            "client_id": creds.client_id,
                            "client_secret": creds.client_secret,
                            "scopes": creds.scopes,
                        }
                    )
                    db.add(user_creds)
                    db.commit()
                    print(">>> Refreshed and saved updated credentials.")
                else:
                    print(">>> No refresh token available.")
                    raise RefreshError("No refresh token.")

            service = build("gmail", "v1", credentials=creds)

            # Calculate the date one month ago
            start_of_month = datetime.now().replace(day=1)
            formatted_date = start_of_month.strftime("%Y/%m/%d")

            # Original query
            base_query = 'from:alerts@hdfcbank.net subject:"UPI TXN"'
            query = f"{base_query} after:{formatted_date}"
            message_ids = list_all_matching_messages(service, query=query)

            transactions = []
            for msg in message_ids:
                msg_detail = (
                    service.users().messages().get(userId="me", id=msg["id"]).execute()
                )
                txn = parse_transaction_from_email(msg_detail)
                if txn and txn["amount"] > 0:
                    transactions.append(txn)

            print(">>> Transactions extracted:", transactions)
            return jsonify(transactions)

        except RefreshError as e:
            print(">>> RefreshError occurred:", str(e))
            db.delete(user_creds)
            db.commit()
            return (
                "403 Not Authorized: Token invalid or expired. Please <a href='/email/authorize'>authorize</a> again.",
                403,
            )
