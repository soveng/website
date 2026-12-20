const titles = {
  '/blog/announcement-of-announcement/': 'Announcing the first Madeira cohort',
  '/nostr.html': 'Nostr: Un-silo the Web | Archive',
  '/projects/nostr/': 'Nostr: Open protocol and connected projects',
};

export const metadataTitle = (title, path) => titles[path] || title;
