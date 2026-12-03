'use client';
// Sign-out button. Clears this browser's K.I.N. chat first, so the next person
// to sign in on this device doesn't see the previous conversation.
export default function SignOut({ email, compact = false }: { email: string; compact?: boolean }) {
  return (
    <form
      action="/auth/signout"
      method="post"
      className={`signout ${compact ? 'compact' : ''}`}
      onSubmit={() => {
        try {
          sessionStorage.removeItem('five_chat');
          window.speechSynthesis?.cancel();
        } catch {}
      }}
    >
      {!compact && (
        <span className="muted small">
          Signed in as <b>{email}</b>
        </span>
      )}
      <button className={compact ? 'link-signout' : 'btn'} title={`Signed in as ${email}`}>
        Sign out
      </button>
    </form>
  );
}
