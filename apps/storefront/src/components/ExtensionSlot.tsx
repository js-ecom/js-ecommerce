'use client';

import { useEffect, useState } from 'react';

interface ExtensionSlotProps {
  storeId: string;
  slotName: string;
}

export function ExtensionSlot({ storeId, slotName }: ExtensionSlotProps) {
  const [extensionContent, setExtensionContent] = useState<string | null>(null);

  useEffect(() => {
    // Fetch registered extension widgets mapped to this specific slot
    fetch(`/api/extensions/slots?storeId=${storeId}&slot=${slotName}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.html) setExtensionContent(data.html);
      })
      .catch((err) => console.error('Failed to load extension slot:', err));
  }, [storeId, slotName]);

  if (!extensionContent) return null;

  return (
    <div
      className="extension-slot-wrapper my-4"
      dangerouslySetInnerHTML={{ __html: extensionContent }}
    />
  );
}
