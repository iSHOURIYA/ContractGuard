import * as React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-lg border border-border-subtle bg-surface p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-critical">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="text-[16px] font-semibold text-text-primary">
              Something went wrong
            </h1>
          </div>
          <p className="text-[13.5px] text-text-muted leading-relaxed">
            {this.state.message}
          </p>
          <Button
            variant="primary"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.href = '/dashboard';
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reload workspace</span>
          </Button>
        </div>
      </div>
    );
  }
}
