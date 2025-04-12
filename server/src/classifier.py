from openai import OpenAI
from dotenv import load_dotenv
import json
import os
from src.models import GptTransaction

load_dotenv()
load_dotenv()
api_key = os.getenv("OPENAI_API_KEY")

client = OpenAI(api_key=os.getenv("api_key"))


def classify(transactions: list[dict]):
    # Format data into readable strings
    transaction_str = "[" + ",".join([json.dumps(i) for i in transactions]) + "]"
    query = (
        "Hi there, I want my expenses classified  for this month . Can you help me? Here is my expenditure:\n"
        "Please output the data in the same format as input (list of JSON). ADD A FIELD CALLED 'category'. Must not be called anything else.\n"
        "Please use the name of the receiver and the VPA to find out what type it is.\n"
        "Please do not respond with any text apart from the minified JSON. Respond only with the minified JSON with the added 'category'. Thank you. Thank you. Please produce valid JSON. Thank you.\n"
        f"{transaction_str}"
    )

    print(query)

    messages = [
        {
            "role": "system",
            "content": "You're a helpful classifying  bot. You will receive a database of UPI transactions of a user  which will include amount sent and receiver details. Using the receiver detail you will make another field that will contain the category of the expense.",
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

    print("Response:")
    print(response.choices[0].message.content)

    return response.choices[0].message.content
