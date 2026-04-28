export default function Skeleton({ className = '', variant = 'rect' }) {
  const baseClasses = 'animate-pulse bg-slate-200 dark:bg-slate-800';
  const variantClasses = variant === 'circle' ? 'rounded-full' : 'rounded-lg';
  
  return (
    <div className={`${baseClasses} ${variantClasses} ${className}`} />
  );
}
