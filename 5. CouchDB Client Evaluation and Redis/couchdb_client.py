import os
import couchdb
from credentials import Credentials

creds = Credentials()
username = creds.username
password = creds.password

server = couchdb.Server()
server.resource.credentials = (username, password)

db = server['pokemon']
doc = db.get('6dd5d6afc519a9f2eebbc03ff91f7dda')
print(doc)