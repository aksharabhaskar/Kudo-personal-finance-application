import json
import base64
import re
from datetime import datetime
from src.models import Transaction  # Assuming you saved your models in models.py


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


def parse_transaction_from_email(email):
    headers = email.get("payload", {}).get("headers", [])
    parts = email.get("payload", {}).get("parts", [])
    body_data = parts[0]["body"].get("data") if parts else None
    body_text = decode_email_body(body_data)

    # Extract some basic fields using regex
    amount_match = re.search(r"Amount[:\s]*\$?([\d,.]+)", body_text)
    vendor_match = re.search(r"purchase at (.+)", body_text, re.IGNORECASE)
    date_header = extract_field(headers, "Date")
    subject = extract_field(headers, "Subject")

    if date_header:
        try:
            date_obj = datetime.strptime(date_header, "%a, %d %b %Y %H:%M:%S %z")
            date_str = date_obj.strftime("%Y-%m-%d")
        except:
            date_str = datetime.now().strftime("%Y-%m-%d")
    else:
        date_str = datetime.now().strftime("%Y-%m-%d")

    if amount_match:
        amount = int(float(amount_match.group(1).replace(",", "")))
    else:
        amount = 0  # fallback

    transaction = Transaction(
        amount=amount,
        from_user_id=1,  # Placeholder — you'd link to real user
        to_receiver_id=1,  # Placeholder — you'd link to real receiver
        category="autodetect",
        name=subject or vendor_match.group(1) if vendor_match else "Unknown",
        date=date_str,
    )

    return transaction
