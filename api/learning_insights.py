import json
import os
from collections import Counter
from datetime import date, timedelta
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler

import firebase_admin
from firebase_admin import auth, credentials, firestore


def _verify_session(headers):
    cookie_header = headers.get("Cookie", "")
    cookies = SimpleCookie()
    cookies.load(cookie_header)
    name = "__Host-qb_session" if os.environ.get("VERCEL") == "1" or os.environ.get("NODE_ENV") == "production" else "qb_session"
    morsel = cookies.get(name)
    if not morsel:
        raise ValueError("UNAUTHENTICATED")
    try:
        firebase_admin.get_app()
    except ValueError:
        raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "")
        if not raw:
            raise RuntimeError("Firebase Admin is not configured.")
        firebase_admin.initialize_app(credentials.Certificate(json.loads(raw)))
    return auth.verify_session_cookie(morsel.value, check_revoked=True)


def _clean_history(value):
    if not isinstance(value, list):
        return []
    cleaned = []
    for item in value[-40:]:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title", "Course"))[:100].strip() or "Course"
        try:
            score = max(0, int(item.get("score", 0)))
            total = max(0, int(item.get("total", 0)))
        except (TypeError, ValueError):
            continue
        if total <= 0 or total > 500:
            continue
        weak = item.get("weak", [])
        weak = [str(topic).strip()[:100] for topic in weak[:12] if isinstance(topic, str) and topic.strip()] if isinstance(weak, list) else []
        date_value = str(item.get("date", ""))[:40]
        raw_stats = item.get("topicStats", [])
        topic_stats = []
        if isinstance(raw_stats, list):
            for stat in raw_stats[:30]:
                if not isinstance(stat, dict):
                    continue
                topic = str(stat.get("topic", "")).strip()[:100]
                try:
                    attempted = max(0, min(500, int(stat.get("attempted", 0))))
                    correct = max(0, min(attempted, int(stat.get("correct", 0))))
                except (TypeError, ValueError):
                    continue
                if topic and attempted:
                    topic_stats.append({"topic": topic, "attempted": attempted, "correct": correct})
        cleaned.append({"title": title, "score": min(score, total), "total": total, "weak": weak, "date": date_value, "topicStats": topic_stats})
    return cleaned


def _analyse(history, course_title):
    if not history:
        return {
            "hasData": False,
            "message": "Complete a course exam or mock exam first. Gandalf will use your results to identify patterns rather than guess your weak areas.",
            "overallPercent": None,
            "attempts": 0,
            "trend": "not enough data",
            "strengths": [],
            "weakTopics": [],
            "topicMastery": [],
            "plan": [
                {"day": "Today", "focus": "Complete your first course exam", "duration": "15–25 min"},
                {"day": "Next session", "focus": "Review the questions you missed", "duration": "10–15 min"},
            ],
        }

    total_score = sum(item["score"] for item in history)
    total_questions = sum(item["total"] for item in history)
    percent = round(100 * total_score / total_questions) if total_questions else 0
    weak_counts = Counter(topic for item in history for topic in item["weak"])
    topic_totals = {}
    for item in history:
        for stat in item["topicStats"]:
            bucket = topic_totals.setdefault(stat["topic"], {"attempted": 0, "correct": 0, "sessions": 0, "first": None, "last": None})
            bucket["attempted"] += stat["attempted"]
            bucket["correct"] += stat["correct"]
            bucket["sessions"] += 1
            accuracy = stat["correct"] / stat["attempted"]
            if bucket["first"] is None:
                bucket["first"] = accuracy
            bucket["last"] = accuracy
    topic_mastery = []
    for topic, bucket in topic_totals.items():
        accuracy = round(100 * bucket["correct"] / bucket["attempted"])
        delta = round(100 * (bucket["last"] - bucket["first"]))
        topic_mastery.append({
            "topic": topic,
            "accuracy": accuracy,
            "attempted": bucket["attempted"],
            "sessions": bucket["sessions"],
            "change": delta,
            "level": "mastered" if accuracy >= 85 and bucket["sessions"] >= 2 else "strong" if accuracy >= 75 else "developing" if accuracy >= 55 else "needs work",
        })
    topic_mastery.sort(key=lambda item: (item["accuracy"], -item["attempted"]))
    weak_topics = [
        {"topic": topic, "misses": count, "priority": "high" if count >= 3 else "medium"}
        for topic, count in weak_counts.most_common(5)
    ]
    strengths = []
    if percent >= 80:
        strengths.append("Strong overall accuracy")
    if len(history) >= 2 and history[-1]["score"] / history[-1]["total"] > history[0]["score"] / history[0]["total"]:
        strengths.append("Your latest result improved")
    if not weak_topics and percent >= 70:
        strengths.append("No recurring weak topics recorded")
    if not strengths:
        strengths.append("You have a useful baseline to improve from")

    if len(history) >= 2:
        first = history[0]["score"] / history[0]["total"]
        last = history[-1]["score"] / history[-1]["total"]
        trend = "improving" if last > first + 0.03 else "declining" if last < first - 0.03 else "steady"
    else:
        trend = "one attempt recorded"

    plan = []
    topics = [item["topic"] for item in weak_topics]
    if topics:
        for index, topic in enumerate(topics[:4]):
            plan.append({
                "day": "Today" if index == 0 else f"Day {index + 1}",
                "focus": f"Revisit {topic}; explain it aloud, then answer 5 practice questions",
                "duration": "20 min",
            })
    else:
        plan.append({"day": "Today", "focus": "Attempt a short mixed quiz to expose any hidden gaps", "duration": "15 min"})
    plan.append({"day": "Next session", "focus": "Retest the topics you reviewed without looking at your notes", "duration": "10–15 min"})

    return {
        "hasData": True,
        "message": f"Based on {len(history)} recorded exam result{'s' if len(history) != 1 else ''}. This is a learning aid, not a diagnosis of ability.",
        "overallPercent": percent,
        "attempts": len(history),
        "trend": trend,
        "strengths": strengths,
        "weakTopics": weak_topics,
        "topicMastery": topic_mastery[:12],
        "plan": plan[:5],
        "recentResults": [
            {"title": item["title"], "date": item["date"], "percent": round(100 * item["score"] / item["total"])}
            for item in history[-6:]
        ],
    }


class handler(BaseHTTPRequestHandler):
    def _send(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        origin = self.headers.get("Origin", "")
        host = self.headers.get("X-Forwarded-Host") or self.headers.get("Host", "")
        if not origin or not host:
            return self._send(403, {"error": "A same-origin request is required."})
        from urllib.parse import urlparse
        parsed = urlparse(origin)
        if parsed.netloc.lower() != host.lower() or (os.environ.get("VERCEL") == "1" and parsed.scheme != "https"):
            return self._send(403, {"error": "Cross-origin request blocked."})
        try:
            claims = _verify_session(self.headers)
        except ValueError:
            return self._send(401, {"error": "Your secure session has expired. Sign in again."})
        except Exception:
            return self._send(503, {"error": "Learning insights are temporarily unavailable. Check the academy's Firebase Admin configuration."})

        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 24000:
                return self._send(413, {"error": "The learning history is too large."})
            body = json.loads(self.rfile.read(length))
            # Read the canonical exam history from this authenticated player's
            # existing cloud profile. Never trust browser-supplied scores.
            uid = claims.get("uid")
            if not isinstance(uid, str) or not uid:
                return self._send(401, {"error": "Your player identity could not be verified."})
            snapshot = firestore.client().document(f"users/{uid}").get()
            stored = snapshot.to_dict() or {}
            state = stored.get("state") if isinstance(stored.get("state"), dict) else {}
            history = _clean_history(state.get("hist", []))
            return self._send(200, _analyse(history, "Your studies"))
        except (ValueError, TypeError, json.JSONDecodeError):
            return self._send(400, {"error": "The learning history could not be read."})
        except Exception:
            return self._send(503, {"error": "Your cloud learning profile is temporarily unavailable. Please try again."})

    def do_GET(self):
        return self._send(405, {"error": "Method not allowed."})
