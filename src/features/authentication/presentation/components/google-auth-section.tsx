import { Button } from '@/shared/ui/button';
import { beginGoogleOAuth } from '../../application';

interface GoogleAuthSectionProps {
  intent: 'login' | 'signup';
}

export function GoogleAuthSection({ intent }: GoogleAuthSectionProps) {
  return (
    <Button
      className="w-full"
      variant="outline"
      size="lg"
      type="button"
      onClick={() => beginGoogleOAuth(intent)}
    >
      <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.23 1.15-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.05 21.18 7.21 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5 14.01c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.29H1.01A11.97 11.97 0 0 0 0 11.72c0 1.93.46 3.76 1.01 5.43l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.08 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.01 6.86l3.99 3.14c.98-2.96 3.74-5.25 7-5.25Z"
        />
      </svg>
      <span>Continue with Google</span>
    </Button>
  );
}
