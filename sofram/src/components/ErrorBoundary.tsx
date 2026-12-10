import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, LogOut, RotateCw } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { BrandLogo } from './BrandLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Beklenmeyen bir uygulama hatası oluştu.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          readable =
            'Bu veriye erişim yetkiniz bulunmuyor veya oturumunuzun yenilenmesi gerekiyor.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uygulama hata sınırı:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleSignOut = async () => {
    try {
      await signOut(auth);
    } finally {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5FBF6] p-6 text-[#122017]">
          <div className="w-full max-w-md rounded-3xl border border-[#122017]/10 bg-white p-7 shadow-[0_20px_50px_rgba(16,42,24,0.08)] text-center">
            <div className="flex justify-center">
              <BrandLogo variant="light" showTagline={false} />
            </div>

            <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>

            <h1 className="mt-4 font-display text-xl font-bold text-[#122017]">
              Bir Sorun Oluştu
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5D53]">
              {this.state.message}
            </p>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E8E3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#167430] transition-colors cursor-pointer"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                <span>Sayfayı Yenile</span>
              </button>
              <button
                type="button"
                onClick={() => void this.handleSignOut()}
                className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#122017]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#122017] hover:bg-[#F5FBF6] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Oturumu Kapat</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
