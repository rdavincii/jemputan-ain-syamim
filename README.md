# Jemputan Digital: Walimatul Urus Syamim & Ain

A static, mobile-first wedding invitation in a "maison dorée" garden style. It uses cream paper, sage-green ink, watercolour roses, drapes, urns and candles, with Malay-Islamic touches: Bismillah, Surah Ar-Rum 30:21, a Moorish arch and a rumah Kelantan.

> A **black & gold** version lives in `../jemputan-syamim-ain-noir`. It is a separate site with the same content, RSVP and Sheet.

**Opening:** the guest taps the sage wax seal, the envelope flap lifts, and a silk ribbon with a bow lies across the garden scene. Dragging or tapping the bow unties it and opens the invitation.

**Fonts** (Google Fonts): Pinyon Script for the titles, Cormorant Garamond for body text, Cormorant SC for the caps labels, Playfair Display italic for the accents, and Amiri for the Arabic.

```
index.html          page
styles.css          design + animation
app.js              envelope, ribbon, countdown, RSVP, wishes
config.js           ← EDIT THIS (sheet URL, illustration, music, aturcara)
apps-script/Code.gs ← paste into Google Apps Script
assets/             illustrations (WebP) + your music
assets/src/         original PNGs (not needed online, safe to delete)
```

### Illustrations (`assets/`)
`envelope-paper`, `seal`, `bow`, `garden-scene`, `roses-corner`, `drape`, `venue-house`, `urn`, `candles` and `palms` are all `.webp` files. They are original AI-generated artwork made for this invitation. To replace one, export your artwork as WebP with a transparent background and keep the same filename.

## 1. Connect the RSVP form to your Google Sheet (about 5 minutes)

1. Open your sheet: https://docs.google.com/spreadsheets/d/1wj8-FqVir7Ii5fergRWYNO2bDDXCwuXiv1igC0ofar4/edit
2. **Extensions → Apps Script**. Delete everything there and paste in the whole of `apps-script/Code.gs`. Save.
3. In the function dropdown pick **setup**, then click **Run**. Approve the permissions (*Advanced → Go to project → Allow*). This creates a tab named **RSVP** with headers.
4. **Deploy → New deployment → ⚙ Select type → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. Paste the URL into `config.js` → `scriptUrl: "https://script.google.com/macros/s/…/exec"`.

Each RSVP adds one row with: time, name, phone, attending or not, number of guests, wish, and the invite name (from the `?to=` link).

> If you edit `Code.gs` later: **Deploy → Manage deployments → ✏ → Version: New version → Deploy**. That keeps the same URL.

> **Privacy:** the "Ucapan & doa" section shows only names and wishes, never phone numbers. Make sure the sheet's own sharing is **Restricted**. The script runs as you, so guests never need access to the sheet.

## 2. Personalised links

Add `?to=` to the link and the envelope shows that guest's name:

```
https://your-site/?to=Encik%20Ahmad%20sekeluarga
```

## 3. Add your illustration, music and aturcara

- Couple illustration: save it as `assets/ilustrasi.png` (a transparent PNG or WebP, about 900px wide) and set `illustration: "assets/ilustrasi.png"`. It appears in the hero, standing on the garden balustrade.
- Music: `music: "assets/lagu.mp3"`. It starts when the envelope is opened, and a Muzik button appears in the dock.
- Aturcara: fill in `schedule` in `config.js`.

## 4. Preview locally

```
cd c:\SH\jemputan-syamim-ain
npx serve .
```

## 5. Publish

Any static host works: Cloudflare Pages, Netlify or GitHub Pages. Upload the folder as it is.
