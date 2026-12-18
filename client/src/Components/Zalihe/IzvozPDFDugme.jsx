
import { FileDown } from "lucide-react";

const IzvozPDFDugme = ({ onExport, disabled = false }) => {
  return (
    <button
      type="button"
      onClick={onExport}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <FileDown size={17} />
      Izvezi PDF
    </button>
  );
};

export default IzvozPDFDugme;
