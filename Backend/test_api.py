"""Integration tests. Run only against a dedicated, empty snehgpt_test database."""
import os
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from main import app
from database import Message


class DeploymentTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, MYSQL_PASSWORD="test-only", GEMINI_API_KEY="test-only"))
        self.engine = self.enterContext(patch("main.mysql_engine")).return_value
        self.create = self.enterContext(patch("main.Base.metadata.create_all"))

    def test_startup_outage_and_recovery(self):
        self.create.side_effect = [SQLAlchemyError("private details"), None]
        with TestClient(app) as client:
            self.assertEqual(client.get("/health").json(), {"ok": True})
            self.engine.connect.assert_not_called()
            self.assertEqual(client.get("/ready").json(), {"database": "connected"})
            self.engine.connect.side_effect = SQLAlchemyError("private details")
            response = client.get("/ready")
            self.assertEqual(response.status_code, 503)
            self.assertNotIn("private details", response.text)
            self.assertEqual(client.get("/health").status_code, 200)

    def test_railway_parameters(self):
        from database import mysql_engine
        with patch.dict(os.environ, MYSQL_HOST="example.proxy.rlwy.net", MYSQL_PORT="15140",
                        MYSQL_USER="demo", MYSQL_DATABASE="railway", MYSQL_PASSWORD="a@b:/#"):
            engine = mysql_engine()
            self.addCleanup(engine.dispose)
            url = engine.url
            self.assertEqual((url.host, url.port, url.username, url.database, url.password),
                             ("example.proxy.rlwy.net", 15140, "demo", "railway", "a@b:/#"))


class ApiTests(unittest.TestCase):
    def setUp(self):
        if os.getenv("MYSQL_DATABASE") != "snehgpt_test":
            self.skipTest("Set MYSQL_DATABASE=snehgpt_test in your shell first")
        self.enterContext(patch.dict(os.environ, GEMINI_API_KEY="test-only"))
        self.client = self.enterContext(TestClient(app))
        self.post = self.enterContext(patch("gemini.httpx.post"))
        self.post.return_value = httpx.Response(200, request=httpx.Request("POST", "https://example.org"),
            json={"candidates": [{"content": {"parts": [{"thought": True, "text": "hidden"}, {"text": "Hello!"}]}}]})
        self.assertEqual(self.client.get("/api/thread").json(), [])

    def send(self, tid, text):
        return self.client.post("/api/chat", json={"threadId": tid, "message": text})

    def test_conversations(self):
        self.assertEqual(self.send("a", "Hi 🌍").json(), {"reply": "Hello!"})
        self.send("b", "Other")
        self.assertEqual(len(self.post.call_args.kwargs["json"]["contents"]), 1)
        self.assertEqual(self.send("a", "Again").status_code, 200)
        contents = self.post.call_args.kwargs["json"]["contents"]
        self.assertEqual([c["role"] for c in contents], ["user", "model", "user"])
        self.assertEqual([c["parts"][0]["text"] for c in contents], ["Hi 🌍", "Hello!", "Again"])
        self.assertEqual([t["title"] for t in self.client.get("/api/thread").json()], ["Hi 🌍", "Other"])
        rows = self.client.get("/api/thread/a").json()
        self.assertEqual([m["role"] for m in rows], ["user", "assistant"] * 2)
        for tid in ("a", "b"):
            self.assertEqual(self.client.delete("/api/thread/" + tid).status_code, 200)
        self.assertEqual(self.client.get("/api/thread/a").status_code, 404)
        self.assertEqual(self.client.delete("/api/thread/a").status_code, 404)
        with Session(app.state.engine) as db:
            self.assertIsNone(db.scalar(select(Message.id)))

    def test_failures(self):
        self.assertEqual(self.send("a", "  ").status_code, 400)
        self.post.assert_not_called()
        self.post.return_value = httpx.Response(429)
        self.assertEqual(self.send("a", "Hi").status_code, 429)
        self.post.side_effect = httpx.ReadTimeout("timeout")
        self.assertEqual(self.send("a", "Hi").status_code, 504)
        self.assertEqual(self.client.get("/api/thread").json(), [])

    def test_cors(self):
        origin = os.getenv("FRONTEND_URL", "").strip().rstrip("/") or "http://localhost:5173"
        response = self.client.options("/api/chat", headers={"Origin": origin,
            "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"})
        self.assertEqual(response.headers["access-control-allow-origin"], origin)
