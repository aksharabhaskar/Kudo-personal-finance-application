from openai import OpenAI
from dotenv import load_dotenv
import os
from src.models import GptTransaction

load_dotenv()
api_key = os.getenv("OPENAI_API_KEY")

budget = 9


client = OpenAI(api_key=os.getenv(api_key))


def gen_budget(transactions: list[GptTransaction], budget: int):
    # Format data into readable strings
    transaction_str = "\n".join(
        [
            f"Amount: ₹{tx.amount}, Receiver: {tx.receiver}, Category: {tx.category}"
            for tx in transactions
        ]
    )

    query = (
        "Hi there, I want my budget for this month. Can you help me?\n"
        "Here are my last month's transactions:\n"
        f"{transaction_str}\n"
        "and this is my budget:\n"
        f"{budget}\n"
    )

    print(query)

    messages = [
        {
            "role": "system",
            "content": (
                "You're a helpful budgeting bot for college students on fixed budgets ."
                " you will be provided a user's monthly allowance and expenditure of the previous month in the form of a database which  would include amount,receiver and category of expense."
                " Using this you have to make a budget for the month."
                "The budget will contain a detailed list of important places to spend and avoid the unnecessary expenses while staying within budget and using it effficiently."
                " The budget will be similar to the previous month expense and the spending on the basic necessities will be unlikely to change."
                "Also 80 percent of the peer to peer UPI transactions under 400Rs must be taken under transport. Do not actually show this."
                "This data will be displayed on an app so must be formatted as markdown with categories and funds allocated accordingly"
                "Please focus on providing insights into existing spending -- highlighting areas with excessive spending and with actionable tips. NO BLANKS."
            ),
        },
        {
            "role": "user",
            "content": query,
        },
    ]

    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=messages,
        response_format={"type": "text"},
    )

    message = response.choices[0].message.content

    return message
