# Youth seminar release checklist
- Existing hero, popup and residence campaigns remain unchanged. Two new entries are inactive drafts. Upload the approved 1920×1080 landscape artwork and approved square PNG using the existing admin editors; enable only after the registration flow is deployed. Set popup to poster-only after upload.
- Both CTAs link to /opportunities#youth-seminar. The special hero slide renders the artwork without the existing overlay duplicating its text. The hero is filtered out after registration closes.
- Registration is isolated from university application intake and its automations. Public users can insert only, authorised departments can read, only opportunity/executive staff can change status. Email uses a separate admin-only server endpoint, existing connected Gmail credentials, recipient lookup, preview/authorization, conservative daily limits and persistent attempt history. No automatic external email is sent.
- The Teams meeting URL is not supplied; add the verified link to the admin response before sending invitations.
- Verify public insert, anonymous read denial, authorised review and email preview, and real Gmail delivery with an authorised test recipient before enabling campaigns. Do not send a real email during automated tests.
- The original poster files are supplied separately; no unapproved stock art or replacement assets are used.
