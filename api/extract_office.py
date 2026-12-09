import base64
import io
import json
import zipfile
from http.server import BaseHTTPRequestHandler

MAX_BODY = 4 * 1024 * 1024
MAX_FILE = 3 * 1024 * 1024
MAX_EXPANDED = 24 * 1024 * 1024
MAX_TEXT = 100_000


def respond(handler, status, payload):
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("Content-Length", str(len(raw)))
    handler.end_headers()
    handler.wfile.write(raw)


def extract_docx(data):
    from docx import Document
    doc = Document(io.BytesIO(data))
    chunks = []
    for paragraph in doc.paragraphs:
        value = paragraph.text.strip()
        if value:
            chunks.append(value)
    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip().replace("\\n", " ") for cell in row.cells]
            if any(cells):
                chunks.append(" | ".join(cells))
    return "\\n".join(chunks)


def extract_pptx(data):
    from pptx import Presentation
    deck = Presentation(io.BytesIO(data))
    chunks = []
    for number, slide in enumerate(deck.slides, start=1):
        parts = []
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False):
                value = shape.text.strip()
                if value:
                    parts.append(value)
            if getattr(shape, "has_table", False):
                for row in shape.table.rows:
                    cells = [cell.text.strip().replace("\\n", " ") for cell in row.cells]
                    if any(cells):
                        parts.append(" | ".join(cells))
        if parts:
            chunks.append(f"[Slide {number}]\\n" + "\\n".join(parts))
    return "\\n\\n".join(chunks)


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return respond(self, 400, {"error": "Invalid request size."})
        if length <= 0 or length > MAX_BODY:
            return respond(self, 413, {"error": "Upload is too large. Please keep Word and PowerPoint files under 3 MB."})

        try:
            payload = json.loads(self.rfile.read(length))
            filename = str(payload.get("filename", ""))[:180]
            encoded = payload.get("data", "")
            if not isinstance(encoded, str) or not filename:
                return respond(self, 400, {"error": "Choose a Word or PowerPoint file first."})
            extension = filename.lower().rsplit(".", 1)[-1]
            if extension not in ("docx", "pptx"):
                return respond(self, 415, {"error": "Only .docx and .pptx files are supported here."})
            raw = base64.b64decode(encoded, validate=True)
            if not raw or len(raw) > MAX_FILE:
                return respond(self, 413, {"error": "Keep Word and PowerPoint files under 3 MB."})
            with zipfile.ZipFile(io.BytesIO(raw)) as archive:
                if sum(item.file_size for item in archive.infolist()) > MAX_EXPANDED:
                    return respond(self, 413, {"error": "This document expands beyond the safe processing limit."})
                required = "word/document.xml" if extension == "docx" else "ppt/presentation.xml"
                if required not in archive.namelist():
                    return respond(self, 400, {"error": "That file does not look like a valid Office document."})
            text = extract_docx(raw) if extension == "docx" else extract_pptx(raw)
            text = text.strip()
            if len(text) < 50:
                return respond(self, 422, {"error": "No readable text was found. If this is a scanned document, use OCR or paste the text."})
            return respond(self, 200, {"text": text[:MAX_TEXT], "truncated": len(text) > MAX_TEXT, "characters": len(text)})
        except zipfile.BadZipFile:
            return respond(self, 400, {"error": "The selected file is damaged or is not a valid Office document."})
        except Exception:
            return respond(self, 422, {"error": "Could not extract this document. Try saving it again as .docx or .pptx."})

    def do_GET(self):
        respond(self, 405, {"error": "Use POST to extract a document."})

    def log_message(self, format, *args):
        return
