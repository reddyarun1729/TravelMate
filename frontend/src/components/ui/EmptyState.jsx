import Card from './Card';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <Card className="text-center py-12 px-6 flex flex-col items-center justify-center">
      {Icon && (
        <div className="h-14 w-14 rounded-2xl bg-[#164E3B]/8 text-[#164E3B] flex items-center justify-center mb-4">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="font-display text-lg font-bold text-[#1D2420]">{title}</h3>
      {description && <p className="text-sm text-[#5A655E] max-w-md mt-1.5">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}
