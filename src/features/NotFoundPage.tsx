import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { DashboardIcon } from '@/components/Icons';

export function NotFoundPage() {
  return (
    <div className="card">
      <EmptyState
        icon={<DashboardIcon size={26} />}
        title="Page not found"
        description="The page you are looking for does not exist in this admin app."
        action={
          <Link to="/">
            <Button>Back to dashboard</Button>
          </Link>
        }
      />
    </div>
  );
}
