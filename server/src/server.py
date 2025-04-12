import json
from flask import Flask, request, jsonify, render_template_string, abort, make_response
from sqlmodel import Session as DBSession, select
from flask_cors import CORS
from sqlalchemy.orm import selectinload
from src.models import User, Transaction, Receiver, AuthSession, GptTransaction
from src.db import init_db, engine
from src.sign import email_bp
from src.gpt import gen_budget
from src.classifier import classify
from dotenv import load_dotenv
import os
import uuid
import bcrypt

load_dotenv()
app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "dev-fallback")

CORS(app, supports_credentials=True)

# ------------------------
# Helpers
# ------------------------


def get_token_from_request():
    return request.cookies.get("session_token")


def get_current_user():
    token = get_token_from_request()
    if not token:
        return None
    with DBSession(engine) as session:
        auth = session.exec(
            select(AuthSession).where(AuthSession.session_token == token)
        ).first()
        if auth:
            return auth.user_id
    return None


def require_auth():
    user_id = get_current_user()
    if not user_id:
        abort(403, description="Unauthorized")
    return user_id


# ------------------------
# Auth
# ------------------------


@app.route("/auth/sign_up", methods=["POST"])
def sign_up():
    data = request.json
    raw_password = data.pop("password")
    bank = data.get("bank", "")
    hashed_pw = bcrypt.hashpw(raw_password.encode("utf-8"), bcrypt.gensalt()).decode(
        "utf-8"
    )
    print(data)
    user = User(**data, password=hashed_pw)
    with DBSession(engine) as session:
        session.add(user)
        session.commit()
        session.refresh(user)
    return jsonify(user.dict()), 201


@app.route("/auth/sign_in", methods=["POST"])
def sign_in():
    data = request.json
    email = data.get("email")
    password = data.get("password")
    with DBSession(engine) as session:
        user = session.exec(select(User).where(User.email == email)).first()
        if not user or not bcrypt.checkpw(
            password.encode("utf-8"), user.password.encode("utf-8")
        ):
            return {"error": "Invalid credentials"}, 401
        auth_session = AuthSession(user_id=user.id)
        session.add(auth_session)
        session.commit()
        resp = make_response({"message": "Logged in", "user_id": user.id})
        resp.set_cookie(
            "session_token", auth_session.session_token, httponly=True, samesite="Lax"
        )
        return resp


@app.route("/auth/logout", methods=["POST"])
def logout():
    token = get_token_from_request()
    with DBSession(engine) as session:
        auth = session.exec(
            select(AuthSession).where(AuthSession.session_token == token)
        ).first()
        if auth:
            session.delete(auth)
            session.commit()
    resp = make_response({"message": "Logged out"})
    resp.delete_cookie("session_token")
    return resp


@app.route("/auth/user_info", methods=["GET"])
def user_info():
    user_id = require_auth()
    with DBSession(engine) as session:
        user = session.get(User, user_id)
        return jsonify(user.dict())


# ------------------------
# Transactions
# ------------------------


@app.route("/transactions/browse", methods=["GET"])
def browse_transactions():
    user_id = require_auth()
    with DBSession(engine) as session:
        txs = session.exec(
            select(Transaction)
            .where(Transaction.from_user_id == user_id)
            .options(selectinload(Transaction.receiver))
        ).all()

        # Return transactions including receiver info
        return jsonify(
            [
                {**t.dict(), "receiver": t.receiver.dict() if t.receiver else None}
                for t in txs
            ]
        )


@app.route("/transactions/<int:tx_id>/edit", methods=["POST"])
def edit_transaction(tx_id):
    user_id = require_auth()
    data = request.json

    with DBSession(engine) as session:
        tx = session.get(Transaction, tx_id)
        if not tx or tx.from_user_id != user_id:
            return {"error": "Not found or unauthorized"}, 404

        for key, value in data.items():
            # Skip keys that are likely relationships or nested objects
            if isinstance(value, dict):
                continue

            # Optionally: handle allowed keys only
            if key in {"amount", "category", "name", "date", "to_receiver_id"}:
                setattr(tx, key, value)

        session.commit()
        return jsonify(tx.dict())


@app.route("/transactions/add", methods=["POST"])
def add_transaction():
    user_id = require_auth()
    data = request.json
    data["from_user_id"] = user_id
    tx = Transaction(**data)
    with DBSession(engine) as session:
        session.add(tx)
        session.commit()
        session.refresh(tx)
    return jsonify(tx.dict()), 201


@app.route("/transactions/delete", methods=["POST"])
def delete_transaction():
    user_id = require_auth()
    tx_id = request.json.get("id")
    with DBSession(engine) as session:
        tx = session.get(Transaction, tx_id)
        if not tx or tx.from_user_id != user_id:
            return {"error": "Not found or unauthorized"}, 404
        session.delete(tx)
        session.commit()
        return {"message": "Deleted"}


# ------------------------
# Receivers
# ------------------------


@app.route("/receivers/browse", methods=["GET"])
def browse_receivers():
    user_id = require_auth()
    with DBSession(engine) as session:
        rx = session.exec(select(Receiver).where(Receiver.user_id == user_id)).all()
        unique_receivers = {r.id: r for r in rx}
        return jsonify([r.dict() for r in unique_receivers.values()])


@app.route("/receivers/<int:receiver_id>", methods=["GET"])
def get_receiver(receiver_id):
    user_id = require_auth()
    with DBSession(engine) as session:
        rx = session.exec(
            select(Receiver).where(
                Receiver.id == receiver_id, Receiver.user_id == user_id
            )
        ).first()
        if not rx:
            return {"error": "Not found or unauthorized"}, 404
        return jsonify(rx.dict())


@app.route("/receivers/<int:receiver_id>/edit", methods=["POST"])
def edit_receiver(receiver_id):
    user_id = require_auth()
    data = request.json

    with DBSession(engine) as session:
        rx = session.exec(
            select(Receiver).where(
                Receiver.id == receiver_id, Receiver.user_id == user_id
            )
        ).first()

        if not rx:
            return {"error": "Not found or unauthorized"}, 404

        # Only allow updates to simple, expected fields
        allowed_fields = {"name", "vpa", "default_category", "user_set_name"}
        for key, value in data.items():
            if key in allowed_fields and not isinstance(value, dict):
                setattr(rx, key, value)

        session.commit()
        return jsonify(rx.dict())


@app.route("/receivers/add", methods=["POST"])
def add_receiver():
    user_id = require_auth()
    data = request.json
    rx = Receiver(**data, user_id=user_id)
    with DBSession(engine) as session:
        session.add(rx)
        session.commit()
        session.refresh(rx)
    return jsonify(rx.dict()), 201


# ------------------------
# Email endpoints
# ------------------------

app.register_blueprint(email_bp, url_prefix="/email")

# CHATGPT ENDPOINTS


@app.route("/gpt/analysis", methods=["POST"])
def get_gpt_analysis():
    try:
        data = request.get_json()
        transactions_data = data.get("transactions", [])
        budget = int(data.get("budget", 0))

        transactions = [
            GptTransaction(
                receiver=tx["receiver"], amount=tx["amount"], category=tx["category"]
            )
            for tx in transactions_data
        ]

        result = gen_budget(transactions, budget)
        return jsonify({"result": result})

    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route("/gpt/classify", methods=["POST"])
def classify_endpoint():
    try:
        data = request.get_json()
        if not data or "transactions" not in data:
            return (
                jsonify({"error": "Missing 'transactions' field in request data"}),
                400,
            )

        transactions = data["transactions"]

        if not isinstance(transactions, list):
            return jsonify({"error": "'transactions' should be a list"}), 400

        result = classify(transactions)

        # Try to convert the result to JSON if possible
        try:
            result_json = json.loads(result)
            return jsonify(result_json)
        except json.JSONDecodeError:
            return jsonify({"response": result}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# @app.route("/email/check", methods=["POST"])
# def email_check():
#     return {"status": "ok"}


# @app.route("/email/is_ok", methods=["GET"])
# def email_is_ok():
#     return {"ok": True}


# @app.route("/email/authorize", methods=["GET"])
# def email_authorize():
#     return render_template_string("<h1>Email authorized</h1>")


def main():
    init_db()
    app.run(debug=True, host="0.0.0.0", port=os.getenv("PORT", 9918))
