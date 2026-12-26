"""End-to-end test against a running server with an empty DATA_DIR.

Usage: BASE=http://localhost:3100 ADMIN_EMAIL=... ADMIN_PASSWORD=... python3 tests/e2e.py
Needs: pip install playwright, Google Chrome (for H.264), ffmpeg.
"""
import os, subprocess, tempfile, sys
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE", "http://localhost:3000")
EMAIL, PASSWORD = os.environ["ADMIN_EMAIL"], os.environ["ADMIN_PASSWORD"]
SHOTS = os.environ.get("SHOTS", tempfile.mkdtemp())
TMP = tempfile.mkdtemp()
passed = []


def ok(name):
    passed.append(name)
    print("PASS", name, flush=True)


def make_video(name, seconds, colour):
    path = f"{TMP}/{name}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"color={colour}:s=640x360:d={seconds}",
                    "-f", "lavfi", "-i", f"sine=d={seconds}", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", "-movflags", "+faststart", path], check=True)
    return path


one, two = make_video("one", 12, "0x205080"), make_video("two", 4, "0x803020")
srt = f"{TMP}/mr.srt"
open(srt, "w", encoding="utf-8").write("1\n00:00:00,000 --> 00:00:11,000\nही चाचणी उपशीर्षके आहेत.\n")

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    public = browser.new_context(viewport={"width": 1440, "height": 900})
    admin = browser.new_context(viewport={"width": 1280, "height": 900})
    page, a = public.new_page(), admin.new_page()
    errors = []
    for pg in (page, a):
        pg.on("pageerror", lambda e: errors.append(str(e)))
    a.on("dialog", lambda d: d.accept())

    # Public defaults
    page.goto(BASE)
    expect(page.locator("main a")).to_have_count(18)
    page.wait_for_load_state("networkidle")
    page.screenshot(path=f"{SHOTS}/home-desktop.png", full_page=True)
    ok("18 default categories")
    page.locator("main a", has_text="आग").first.click()
    expect(page.locator("main ol > li")).to_have_count(20)
    expect(page.get_by_text("लवकरच उपलब्ध")).to_have_count(20)
    ok("20 fire entries, all marked coming soon")

    # Security
    assert page.request.get(f"{BASE}/api/admin").status == 401
    assert page.request.post(f"{BASE}/api/admin", data={"action": "deleteCategory", "payload": "fire"}).status == 401
    assert page.request.post(f"{BASE}/api/admin/upload?folder=videos&ext=mp4", data=b"x").status == 401
    ok("admin API refuses anonymous requests")
    a.goto(f"{BASE}/admin")
    a.get_by_label("Email").fill(EMAIL)
    a.get_by_label("Password").fill("wrong-password")
    a.get_by_role("button", name="Sign in").click()
    expect(a.get_by_text("Wrong email or password.")).to_be_visible()
    a.get_by_label("Password").fill(PASSWORD)
    a.get_by_role("button", name="Sign in").click()
    expect(a.get_by_text("Total categories")).to_be_visible()
    expect(a.locator('[data-stat="Total videos"] dd')).to_have_text("20")
    ok("admin sign in and dashboard")
    bad = a.request.post(f"{BASE}/api/admin/upload?folder=videos&ext=mp4", data=b"not a video at all, only text")
    assert bad.status == 400, bad.status
    assert a.request.post(f"{BASE}/api/admin", data={"action": "deleteCategory", "payload": "fire"}, headers={"origin": "https://evil.example"}).status == 401
    ok("fake video and cross-site request rejected")

    # Categories
    tab = lambda name: a.get_by_role("navigation").get_by_role("button", name=name).click()
    tab("Categories")
    a.get_by_role("button", name="+ Add category").click()
    a.locator('input[name="name_mr"]').fill("चाचणी विभाग")
    a.get_by_label("English name").fill("Test category")
    a.get_by_role("button", name="Save category").click()
    expect(a.get_by_text("Category saved")).to_be_visible()
    row = a.locator("li", has_text="चाचणी विभाग").first
    row.get_by_role("button", name="+ Subcategory").click()
    a.locator('input[name="name_mr"]').fill("चाचणी उपविभाग")
    a.get_by_role("button", name="Save category").click()
    expect(a.locator("li", has_text="चाचणी उपविभाग").first).to_be_visible()
    page.goto(BASE)
    expect(page.locator("main a")).to_have_count(19)
    page.locator("main a", has_text="चाचणी विभाग").click()
    expect(page.get_by_role("link", name="चाचणी उपविभाग")).to_be_visible()
    ok("category and subcategory creation appear publicly")

    handle = a.get_by_role("button", name="Drag to reorder Flood")
    target = a.get_by_role("button", name="Drag to reorder Fire", exact=True)
    handle.scroll_into_view_if_needed()
    target.scroll_into_view_if_needed()
    s, t = handle.bounding_box(), target.bounding_box()
    a.mouse.move(s["x"] + 10, s["y"] + 10); a.mouse.down(); a.mouse.move(t["x"] + 10, t["y"] + 5, steps=15); a.mouse.up()
    expect(a.get_by_text("Order saved")).to_be_visible()
    page.goto(BASE)
    expect(page.locator("main a").first).to_contain_text("पूर")
    ok("drag and drop reorder")

    row = a.locator("li", has_text="Drought").first
    row.get_by_role("button", name="Enabled").click()
    expect(a.get_by_text("Category disabled")).to_be_visible()
    page.goto(BASE)
    expect(page.locator("main a", has_text="दुष्काळ")).to_have_count(0)
    ok("disabling hides a category")

    # Videos: upload, auto duration, thumbnail, subtitles, publish
    tab("Videos")

    item = lambda title: a.locator("li", has=a.get_by_text(title, exact=True))

    def upload(title, path, subtitles=None):
        item(title).get_by_role("button", name="Edit").click()
        a.get_by_label("Video file").set_input_files(path)
        expect(a.get_by_text("Duration detected")).to_be_visible(timeout=20000)
        if subtitles:
            a.locator('input[name="subtitle"]').set_input_files(subtitles)
        a.get_by_role("button", name="Save video").click()
        expect(a.get_by_role("dialog")).to_have_count(0, timeout=30000)

    first, second = "आग लागल्यास काय करावे?", "धुरापासून स्वतःचा बचाव कसा करावा?"
    upload(first, one, srt)
    upload(second, two)
    expect(item(first)).to_contain_text("0:12")
    ok("MP4 upload with detected duration")
    tab("Dashboard")
    expect(a.locator('[data-stat="Uploaded video duration"] dd')).to_have_text("0:16")
    tab("Videos")

    page.goto(f"{BASE}/category?id=fire")
    expect(page.get_by_text("लवकरच उपलब्ध")).to_have_count(18)
    thumb = page.locator("main ol > li").first.locator("img").first
    assert thumb.get_attribute("src").startswith("/api/media/")
    page.wait_for_load_state("networkidle")
    page.screenshot(path=f"{SHOTS}/category.png")
    ok("thumbnails generated and published videos shown")

    page.locator("main ol > li").first.locator("a").click()
    page.wait_for_function("() => { const v = document.querySelector('video'); return v && !v.paused && v.currentTime > 0.5 }", timeout=15000)
    ok("video starts immediately on click")
    page.wait_for_function("() => { const t = document.querySelector('video').textTracks[0]; return t && t.mode === 'showing' && t.activeCues && t.activeCues.length === 1 }")
    ok("Marathi subtitles (SRT converted) showing")
    r = page.request.get(BASE + page.locator("video").get_attribute("src"), headers={"range": "bytes=0-99"})
    assert r.status == 206 and len(r.body()) == 100
    ok("range requests (seeking)")
    page.get_by_role("button", name="थांबवा").click()
    assert page.evaluate("document.querySelector('video').paused")
    page.get_by_role("slider", name="व्हिडिओ प्रगती").fill("6")
    assert abs(page.evaluate("document.querySelector('video').currentTime") - 6) < 0.6
    page.get_by_role("slider", name="आवाज", exact=True).fill("0.5")
    assert page.evaluate("document.querySelector('video').volume") == 0.5
    page.screenshot(path=f"{SHOTS}/player.png")
    page.get_by_role("button", name="पूर्ण स्क्रीन").click()
    page.wait_for_function("() => !!document.fullscreenElement")
    page.evaluate("document.exitFullscreen()")
    ok("pause, seek, volume, fullscreen")

    page.get_by_role("button", name="पुढील व्हिडिओ").click()
    expect(page.locator("h2")).to_contain_text(second)
    page.get_by_role("button", name="मागील व्हिडिओ").click()
    expect(page.locator("h2")).to_contain_text(first)
    page.wait_for_function("() => document.querySelector('video').duration > 11")
    page.evaluate("const v = document.querySelector('video'); v.currentTime = 11.5; v.play()")
    expect(page.get_by_text("सेकंदात")).to_be_visible(timeout=8000)
    expect(page.locator("h2")).to_contain_text(second, timeout=10000)
    page.wait_for_function("() => { const v = document.querySelector('video'); return !v.paused }")
    ok("previous, next and automatic next playback")

    # Offline
    page.goto(f"{BASE}/category?id=fire")
    page.evaluate("navigator.serviceWorker.ready")
    page.reload()
    page.locator("main ol > li").first.get_by_role("button").click()
    expect(page.locator("main ol > li").first.get_by_role("button")).to_contain_text("जतन केले", timeout=20000)
    public.set_offline(True)
    page.goto(BASE)
    expect(page.locator("main a")).to_have_count(18)  # 18 defaults + 1 new - 1 disabled
    page.locator("main a", has_text="आग").first.click()
    expect(page.locator("main ol > li")).to_have_count(20)
    page.locator("main ol > li").first.locator("a").click()
    page.wait_for_selector("video")
    page.evaluate("document.querySelector('video').play()")
    page.wait_for_function("() => document.querySelector('video').currentTime > 0.5", timeout=15000)
    page.evaluate("document.querySelector('video').currentTime = 8")
    page.wait_for_function("() => document.querySelector('video').currentTime > 8.2", timeout=15000)
    public.set_offline(False)
    ok("offline: app opens, saved video plays and seeks")

    # Publish state, delete, settings
    item(second).get_by_role("button", name="Published").click()
    expect(a.get_by_text("Video unpublished")).to_be_visible()
    page.goto(f"{BASE}/category?id=fire")
    expect(page.locator("main ol > li")).to_have_count(19)
    ok("unpublishing hides a video")

    src = a.request.get(f"{BASE}/api/admin").json()["videos"]
    media = next(v for v in src if v["id"] == "fire-2")["video_url"]
    item(second).get_by_role("button", name="Delete").click()
    expect(a.get_by_text("Video deleted")).to_be_visible()
    assert a.request.get(BASE + media).status == 404
    ok("deleting a video removes its file")

    a.get_by_role("button", name="+ Add video").click()
    a.locator('input[name="title_mr"]').fill("बाह्य दुवा चाचणी")
    a.get_by_label("External link").check()
    a.get_by_label("Video link").fill("https://youtu.be/aaaaaaaaaaa")
    a.get_by_label("Video link").blur()
    a.locator('input[name="published"]').check()
    a.get_by_role("button", name="Save video").click()
    expect(a.get_by_role("dialog")).to_have_count(0)
    expect(a.locator("li", has_text="बाह्य दुवा चाचणी")).to_be_visible()
    ok("external YouTube link accepted")

    tab("Categories")
    a.locator("li", has_text="चाचणी विभाग").first.get_by_role("button", name="Delete").first.click()
    expect(a.get_by_text("Category deleted")).to_be_visible()
    expect(a.get_by_text("चाचणी उपविभाग")).to_have_count(0)
    ok("delete category with its subcategory")

    tab("Settings")
    a.get_by_label("Application name").fill("चाचणी नाव")
    a.get_by_label("Primary logo").set_input_files(os.path.join(os.path.dirname(__file__), "..", "public", "icons", "icon-192.png"))
    a.get_by_role("button", name="Save settings").click()
    expect(a.get_by_text("Settings saved")).to_be_visible()
    page.goto(BASE)
    expect(page.locator("h1")).to_have_text("चाचणी नाव")
    assert page.request.get(f"{BASE}/api/manifest").json()["name"] == "चाचणी नाव"
    ok("settings and logo reflect publicly")

    a.get_by_role("button", name="Sign out").click()
    expect(a.get_by_role("button", name="Sign in")).to_be_visible()
    assert a.request.get(f"{BASE}/api/admin").status == 401
    ok("sign out")

    # Responsive: no sideways scrolling on any screen size
    for w, h, name in [(360, 740, "phone"), (820, 1180, "tablet"), (1920, 1080, "tv"), (3840, 2160, "panel4k")]:
        ctx = browser.new_context(viewport={"width": w, "height": h})
        m = ctx.new_page()
        for path in ["/", "/category?id=fire", "/watch?id=fire-1"]:
            m.goto(BASE + path)
            m.wait_for_load_state("networkidle")
            over = m.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert over <= 0, f"{name} {path} overflows by {over}px"
            m.screenshot(path=f"{SHOTS}/{name}-{path.split('?')[0].strip('/') or 'home'}.png")
        ctx.close()
    ok("phone, tablet, TV and 4K layouts")

    assert not errors, errors
    ok("no page errors")
    browser.close()

print(f"\n{len(passed)} checks passed. Screenshots: {SHOTS}")
