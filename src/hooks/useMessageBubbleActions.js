import { useCallback, useState } from 'react';

export default function useMessageBubbleActions() {
  const [activeMessageId, setActiveMessageId] = useState(null);

  const toggleMessageActions = useCallback((messageId) => {
    setActiveMessageId((currentId) => (currentId === messageId ? null : messageId));
  }, []);

  const closeMessageActions = useCallback(() => {
    setActiveMessageId(null);
  }, []);

  const isMessageActionsVisible = useCallback(
    (messageId) => activeMessageId === messageId,
    [activeMessageId],
  );

  return {
    toggleMessageActions,
    closeMessageActions,
    isMessageActionsVisible,
  };
}
