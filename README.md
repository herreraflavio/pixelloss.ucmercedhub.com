# pixelloss.ucmercedhub.com

After changing CSS or JavaScript, run `node scripts/version-assets.mjs` and commit
the updated `index.html`. Each asset URL includes a hash of the file so returning
visitors get the matching version. Use `node scripts/version-assets.mjs --check`
to verify the URLs without editing files.
