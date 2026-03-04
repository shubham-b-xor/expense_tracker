export default function LoadingOverlay() {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/20 backdrop-blur-sm">
      <div className="h-11 w-11 animate-spin rounded-full border-4 border-white/40 border-t-blue-600" />
    </div>
  );
}
