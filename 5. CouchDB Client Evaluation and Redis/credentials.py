import os
from dotenv import load_dotenv

class Credentials:
    def __init__(self):
        load_dotenv('credentials.env')

        self.username = os.getenv('USERNAME')
        self.password = os.getenv('PASSWORD')