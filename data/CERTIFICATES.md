# Certificate archive

Edit `certificates.js` to add or update an entry; the presentation needs no changes.

1. Put the actual certificate PDF or image in `assets/certificates/`.
2. Add a readable image preview (`image`) and a small preview (`thumbnail`, optional).
3. Add a record with `id`, `title`, `issuer`, `date`, `category`, `image`, `pdf`, `credentialId`, and `verificationUrl`.
4. Choose `development`, `cloud-backend`, or `achievements`.
5. Use an ISO date (`YYYY-MM-DD`), a year when that is all the source provides, or `null` when absent. Use `null` for any missing PDF, ID, or verification URL. Never derive verification links from filenames.
6. Run `npm run build:certificates` from the portfolio directory.

Counts and galleries update automatically. Images load independently of PDFs; PDFs are requested only when opened or downloaded. The supplied image-only ASEAN certificate keeps its original image download. The three Cisco verification URLs were decoded directly from the QR codes printed on the certificates. No PDF or verification URL has been invented.

## Source provenance

The five records were transcribed from the four PDFs and one JPEG in the supplied `C:/portfolio/cert` folder. Original documents are copied into the deployable site.

The interactive component is the official React Bits Folder JS/CSS implementation retrieved on 2026-12-10 from:
https://github.com/DavidHDev/react-bits/tree/main/src/content/Components/Folder

Its existing `items`, `label`, `open`, `onOpenChange`, `onItemClick`, `mode`, `variant`, `size`, `layout`, `intro`, `tilt`, `bounce`, `speed`, and interaction props are used directly. Two small local extensions allow an empty archive without demo documents and a `frontContent` label that moves with the flap. The solid variant avoids adding four more WebGL contexts to the page.
