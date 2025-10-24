import os
from cloudant.client import CouchDB
from credentials import Credentials

creds = Credentials()
username = creds.username
password = creds.password

client = CouchDB(username, password, url="http://localhost:5984", connect=True)

db = client['pokemon']
doc = db['6dd5d6afc519a9f2eebbc03ff91f7dda']
print(doc)