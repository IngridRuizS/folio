# Folio

[Open the studio](https://ingridruizs.github.io/folio/#admin) · [Read The Quiet Mountain](https://ingridruizs.github.io/folio/sample.html)

Choose **New booklet**, then add JPG, PNG, PDF or DOCX files. Arrange the pages, save a draft and preview it. Check Word formatting before publishing. Use PDF for fixed page breaks. Only import trusted files.

## Publishing

Drafts live in the current browser profile. Keep the originals and export a copy for backup. The editor opens for anyone, but GitHub controls who can publish to this repository. Everyone can see published files and previous versions in the public repository.

1. Choose **Publish** and **Download for GitHub**.
2. Open **GitHub upload** and upload the file with its original name to the root of main. Commit the changes using an account with write access.
3. Allow Pages to deploy and use **Check link** before sharing. Updating a draft uses the same filename. Remove any duplicate download suffix before uploading.

The owner can also use Direct publishing with a fine-grained token scoped to this repository and Contents read and write. Never share a token or commit it. Only use the original trusted studio. The reader works without credentials. The manual upload option requires no token.

## Development

Use Node 22 or newer. Run npm install and npm run build from the repository root. The build extracts the cover from sample.html and bundles the reader, editor, PDF.js, docx-preview, JSZip and html2canvas into index.html. Keep sample.html when rebuilding. Serve the root of main with GitHub Pages.
