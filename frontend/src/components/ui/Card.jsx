export default function Card({ children, className = '', hover = false, padding = 'p-6', ...props }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-[#E5E9E2] shadow-soft ${
        hover ? 'transition-all duration-300 hover:shadow-card-hover hover:-translate-y-0.5' : ''
      } ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
