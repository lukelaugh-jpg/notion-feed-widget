# Notion Feed Widget

Embeddable Instagram-style feed preview for a master Notion content database.

## Expected Notion properties

- `Name`
- `Client Name` (formula text)
- `Post Date` (date)
- `Visual` (files)
- optional `Caption`

## Notes

- The widget filters by `Client Name`.
- It sorts by `Post Date`, then `created_time` to break ties.
- If `Visual` contains multiple files, it uses the first file.
- If that first file is a video, it renders a muted looping video tile.

## Local setup

1. Create `.env.local` from `.env.example`
2. Install dependencies:

```bash
npm install
```

3. Run locally:

```bash
npm run dev
```

4. Open:

```text
http://localhost:3000/?client=Client%201&secret=change-me
```
