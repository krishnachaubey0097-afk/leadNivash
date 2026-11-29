import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, Mail, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { BRAND_CONTACT, BRAND_NAME } from '../../config/constants';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled app error:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleReportIssue = () => {
    const errorDetails = this.state.error?.message || 'Unknown error';
    const subject = encodeURIComponent(`${BRAND_NAME} Issue Report`);
    const body = encodeURIComponent(`Hello ${BRAND_NAME} Support,\n\nI encountered an issue on the app: "${errorDetails}".`);
    window.location.href = `mailto:${BRAND_CONTACT.email}?subject=${subject}&body=${body}`;
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-surface border border-border p-6 sm:p-8 rounded-card shadow-card space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-danger flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            
            <div>
              <h1 className="text-lg font-black text-ink font-heading">
                Something went wrong
              </h1>
              <p className="text-xs text-muted leading-relaxed mt-1">
                An unexpected error occurred. Please refresh the page to try again, or reach out to our support team if the issue persists.
              </p>
            </div>

            {/* Display error detail if available */}
            {this.state.error && (
              <div className="p-3 rounded-xl bg-bg border border-border/80 text-left text-xs font-mono text-danger overflow-x-auto max-h-32">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Button onClick={this.handleRetry} pill className="flex-1 text-xs">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                <span>Reload Page</span>
              </Button>
              <Button onClick={this.handleReportIssue} variant="secondary" pill className="flex-1 text-xs">
                <Mail className="w-3.5 h-3.5 mr-1.5 text-brand-600" />
                <span>Email Support</span>
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
