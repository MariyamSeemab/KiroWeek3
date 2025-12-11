import { GraphPanel } from './GraphPanel';

interface GraphDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GraphDashboard: React.FC<GraphDashboardProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl h-5/6 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            📊 Analytics Dashboard
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        {/* Graph Grid */}
        <div className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-auto">
          <GraphPanel className="h-80" />
          <div className="bg-white rounded-lg shadow-lg p-4 h-80">
            <GraphPanel className="h-full" />
          </div>
          <div className="bg-white rounded-lg shadow-lg p-4 h-80">
            <GraphPanel className="h-full" />
          </div>
          <div className="bg-white rounded-lg shadow-lg p-4 h-80">
            <GraphPanel className="h-full" />
          </div>
        </div>
      </div>
    </div>
  );
};