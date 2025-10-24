import os
import json
import time
import redis

from cloudant.client import CouchDB
from dotenv import load_dotenv

load_dotenv('credentials.env')

username = os.getenv('USERNAME')
password = os.getenv('PASSWORD')

client = CouchDB(username, password, url='http://localhost:5984', connect=True)
db = client['pokemon']
r = redis.Redis(host='localhost', port=6379, db=0)

def get_pokemon(id):
    cache_key = f'pokemon:{id}'
    cached = r.get(cache_key)
    if cached:
        return json.loads(cached)
    
    doc = db[id]
    r.setex(cache_key, 300, json.dumps(doc))
    return doc

if __name__ == "__main__":
    print(get_pokemon('6dd5d6afc519a9f2eebbc03ff91f7dda'))