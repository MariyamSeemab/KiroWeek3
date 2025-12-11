/**
 * LayerToggle - Checkbox control for map layer visibility
 */

interface LayerToggleProps {
  label: string;
  checked: boolean;
  onChange: () => void;
  icon?: string;
}

export function LayerToggle({ label, checked, onChange, icon }: LayerToggleProps) {
  return (
    <label className="flex items-center gap-3 p-2 rounded hover:bg-navy-light transition-colors cursor-pointer group">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-5 h-5 rounded border-2 border-accent-blue bg-navy-dark checked:bg-accent-blue checked:border-accent-blue focus:ring-2 focus:ring-accent-blue focus:ring-offset-2 focus:ring-offset-navy-medium cursor-pointer transition-colors"
      />
      <span className="flex items-center gap-2 text-sm text-white group-hover:text-accent-blue transition-colors">
        {icon && <span aria-hidden="true">{icon}</span>}
        {label}
      </span>
    </label>
  );
}
