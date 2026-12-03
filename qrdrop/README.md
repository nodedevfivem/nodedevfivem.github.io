# Transferee

QR-code file transfer between PC and phone, by NODE Development.
Live at https://nodedevfivem.github.io/qrdrop/

- Files go directly between the two browsers over WebRTC (encrypted). Nothing is uploaded.
- PeerJS's free public server is only used so the two devices can find each other.
- The sender's page must stay open until the transfer is done.
- Use limits (1/3/5/8/10), expiry timer, optional PIN, multiple files and folders.
- "Receive files" shows a QR so a phone can send files to the PC.
- Transfer history is stored in the browser (localStorage) on each device only.
