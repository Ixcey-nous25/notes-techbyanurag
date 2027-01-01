from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "pdfs"
OUT.mkdir(parents=True, exist_ok=True)

GUIDES = [
    ("xss-dom-auditing-cheatsheet.pdf", "DOM XSS Auditing Cheatsheet", "CWE-79 / OWASP A03", [
        ("Sources", "location, hash, referrer, postMessage, storage"),
        ("Sinks", "innerHTML, document.write, eval, Function, URL sinks"),
        ("Controls", "textContent, strict DOMPurify allowlist, Trusted Types"),
    ]),
    ("sqli-testing-field-guide.pdf", "SQL Injection Testing Field Guide", "CWE-89 / OWASP A03", [
        ("UNION", "Confirm column count and compatible types"),
        ("Boolean blind", "Compare stable true/false response differences"),
        ("Time blind", "Use DB-specific delay with repeated low-volume probes"),
    ]),
    ("linux-privesc-checklist.pdf", "Linux Privilege Escalation Checklist", "CWE-250", [
        ("Identity", "id, sudo -l, groups, kernel and hostname"),
        ("Permissions", "SUID/SGID, capabilities, writable binaries"),
        ("Execution", "Cron, systemd, PATH, shell startup files"),
    ]),
    ("burp-suite-appsec-workflow.pdf", "Burp Suite AppSec Workflow", "Application Security", [
        ("Proxy", "Scope, capture, API routes, auth boundaries"),
        ("Repeater", "Change one variable and compare exact baseline"),
        ("Intruder", "Single-position, bounded, rate-aware payload tests"),
    ]),
    ("ssrf-auth-bypass-playbook.pdf", "SSRF & Cloud Metadata Playbook", "CWE-918 / OWASP API1", [
        ("Destinations", "Allowlist hosts and reject private/reserved ranges"),
        ("DNS", "Revalidate resolution and prevent rebinding"),
        ("Cloud", "IMDSv2 token, workload identity, hop limit"),
    ]),
    ("owasp-api-security-reference.pdf", "OWASP API Security Reference", "OWASP API Top 10", [
        ("BOLA", "Verify subject, object owner, action and tenant"),
        ("Auth", "Validate JWT alg, issuer, audience and claims"),
        ("Inventory", "Version, undocumented routes and shadow API assets"),
    ]),
]


def generate(filename, title, reference, rows):
    doc = SimpleDocTemplate(str(OUT / filename), pagesize=A4,
        rightMargin=16*mm, leftMargin=16*mm, topMargin=16*mm, bottomMargin=16*mm,
        title=title, author="Anurag Network")
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleCyber", parent=styles["Title"], textColor=colors.HexColor("#102a43"),
        fontName="Helvetica-Bold", fontSize=20, leading=24)
    heading = ParagraphStyle("HeadingCyber", parent=styles["Heading2"],
        textColor=colors.HexColor("#087f5b"), fontName="Helvetica-Bold", spaceBefore=8)

    story = [
        Paragraph(title, title_style),
        Paragraph(reference, ParagraphStyle("Ref", parent=styles["Normal"], fontName="Helvetica-Bold",
            textColor=colors.HexColor("#42636f"), fontSize=9)),
        Spacer(1, 7*mm),
        Paragraph("Field guide summary", heading),
        Paragraph("Authorized defensive assessment reference. Record scope, baseline behavior, and evidence; do not collect unnecessary personal or production data.", styles["BodyText"]),
        Spacer(1, 5*mm),
    ]

    table_rows = [["Area", "Checklist"]]
    table_rows += [[area, check] for area, check in rows]
    table = Table(table_rows, colWidths=[38*mm, 128*mm], repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#087f5b")),
        ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTNAME", (0,1), (0,-1), "Helvetica-Bold"),
        ("GRID", (0,0), (-1,-1), 0.5, colors.HexColor("#9fb3bd")),
        ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.HexColor("#f7fbfc"), colors.HexColor("#eaf3f4")]),
        ("LEFTPADDING", (0,0), (-1,-1), 6),
        ("RIGHTPADDING", (0,0), (-1,-1), 6),
        ("TOPPADDING", (0,0), (-1,-1), 6),
        ("BOTTOMPADDING", (0,0), (-1,-1), 6),
    ]))
    story += [table, Spacer(1, 8*mm), Paragraph("Remediation", heading)]
    story += [
        Paragraph("Fail closed at the server, prefer allowlists and parameterized APIs, minimize privilege, log safe non-sensitive diagnostics, and verify fixes with reproducible negative tests.", styles["BodyText"]),
        Spacer(1, 5*mm),
        Paragraph("Verification checklist", heading),
    ]
    story += [
        Paragraph("[ ] Scope and authorization confirmed", styles["BodyText"]),
        Paragraph("[ ] Baseline captured", styles["BodyText"]),
        Paragraph("[ ] Minimal proof completed", styles["BodyText"]),
        Paragraph("[ ] Remediation implemented", styles["BodyText"]),
        Paragraph("[ ] Negative regression test passed", styles["BodyText"]),
        Spacer(1, 8*mm),
        Paragraph("Anurag Network / TechbyAnurag · Field guide", ParagraphStyle(
            "Footer", parent=styles["Normal"], alignment=TA_CENTER,
            textColor=colors.HexColor("#78909c"), fontSize=8)),
    ]
    doc.build(story)


for guide in GUIDES:
    generate(*guide)
    print(guide[0])
