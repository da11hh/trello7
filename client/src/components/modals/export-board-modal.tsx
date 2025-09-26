import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Download,
  FileText,
  Image,
  Table,
  Code,
  Calendar,
  CheckSquare,
  Tag,
  Users,
  MessageSquare,
  Paperclip,
  Activity,
  AlertCircle,
  Check,
} from "lucide-react";
import type { Board } from "@/types";

interface ExportOptions {
  format: 'json' | 'csv' | 'pdf' | 'html';
  includeCards: boolean;
  includeComments: boolean;
  includeAttachments: boolean;
  includeActivities: boolean;
  includeLabels: boolean;
  includeMembers: boolean;
  includeChecklists: boolean;
  includeArchivedItems: boolean;
}

interface ExportBoardModalProps {
  board: Board;
  isOpen: boolean;
  onClose: () => void;
}

const formatOptions = [
  {
    id: 'json',
    name: 'JSON',
    description: 'Formato estruturado para desenvolvedores',
    icon: Code,
    extension: '.json',
    supportsAll: true,
  },
  {
    id: 'csv',
    name: 'CSV (Excel)',
    description: 'Planilha para análise de dados',
    icon: Table,
    extension: '.csv',
    supportsAll: false,
    limitations: ['Apenas cartões e listas', 'Sem anexos ou comentários'],
  },
  {
    id: 'pdf',
    name: 'PDF',
    description: 'Documento formatado para impressão',
    icon: FileText,
    extension: '.pdf',
    supportsAll: false,
    limitations: ['Layout visual', 'Sem dados estruturados'],
  },
  {
    id: 'html',
    name: 'HTML',
    description: 'Página web navegável',
    icon: Image,
    extension: '.html',
    supportsAll: true,
  },
];

const contentOptions = [
  {
    key: 'includeCards',
    label: 'Cartões',
    description: 'Títulos, descrições e posições dos cartões',
    icon: FileText,
    required: true,
  },
  {
    key: 'includeComments',
    label: 'Comentários',
    description: 'Todos os comentários dos cartões',
    icon: MessageSquare,
    required: false,
  },
  {
    key: 'includeAttachments',
    label: 'Anexos',
    description: 'Links e informações dos arquivos anexados',
    icon: Paperclip,
    required: false,
  },
  {
    key: 'includeActivities',
    label: 'Histórico de Atividades',
    description: 'Log completo de todas as ações realizadas',
    icon: Activity,
    required: false,
  },
  {
    key: 'includeLabels',
    label: 'Etiquetas',
    description: 'Todas as etiquetas e suas associações',
    icon: Tag,
    required: false,
  },
  {
    key: 'includeMembers',
    label: 'Membros',
    description: 'Informações dos membros e atribuições',
    icon: Users,
    required: false,
  },
  {
    key: 'includeChecklists',
    label: 'Checklists',
    description: 'Todos os checklists e itens',
    icon: CheckSquare,
    required: false,
  },
  {
    key: 'includeArchivedItems',
    label: 'Itens Arquivados',
    description: 'Cartões e listas arquivados',
    icon: Calendar,
    required: false,
  },
];

export default function ExportBoardModal({
  board,
  isOpen,
  onClose,
}: ExportBoardModalProps) {
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'json',
    includeCards: true,
    includeComments: true,
    includeAttachments: true,
    includeActivities: true,
    includeLabels: true,
    includeMembers: true,
    includeChecklists: true,
    includeArchivedItems: false,
  });

  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async (options: ExportOptions) => {
      const response = await fetch(`/api/boards/${board.id}/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(options),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Falha ao exportar board');
      }

      const blob = await response.blob();
      const selectedFormat = formatOptions.find(f => f.id === options.format);
      const filename = `${board.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}${selectedFormat?.extension}`;
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      return { filename };
    },
    onSuccess: (result) => {
      toast({
        title: "Export concluído",
        description: `O board foi exportado como "${result.filename}".`,
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro ao exportar",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleExport = () => {
    setIsExporting(true);
    exportMutation.mutate(exportOptions);
  };

  const updateOption = (key: keyof ExportOptions, value: any) => {
    setExportOptions(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const selectedFormat = formatOptions.find(f => f.id === exportOptions.format);
  const isFormatLimited = selectedFormat && !selectedFormat.supportsAll;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Exportar Board
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6">
          {/* Format Selection */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Formato de Exportação</Label>
              <p className="text-sm text-muted-foreground">
                Escolha o formato desejado para o arquivo exportado.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {formatOptions.map((format) => {
                const FormatIcon = format.icon;
                const isSelected = exportOptions.format === format.id;

                return (
                  <div
                    key={format.id}
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => updateOption('format', format.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-md ${
                        isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}>
                        <FormatIcon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{format.name}</h3>
                          {isSelected && <Check className="w-4 h-4 text-primary" />}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {format.description}
                        </p>
                        {format.limitations && (
                          <div className="mt-2">
                            {format.limitations.map((limitation, index) => (
                              <Badge
                                key={index}
                                variant="outline"
                                className="mr-1 mb-1 text-xs"
                              >
                                {limitation}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {isFormatLimited && (
              <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <strong>Formato limitado:</strong> Algumas opções de conteúdo podem não estar disponíveis para este formato.
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Content Options */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Conteúdo a Incluir</Label>
              <p className="text-sm text-muted-foreground">
                Selecione quais dados deseja incluir na exportação.
              </p>
            </div>

            <div className="space-y-3">
              {contentOptions.map((option) => {
                const OptionIcon = option.icon;
                const isChecked = exportOptions[option.key as keyof ExportOptions] as boolean;
                const isDisabled = option.required || (isFormatLimited && option.key !== 'includeCards');

                return (
                  <div
                    key={option.key}
                    className={`flex items-start gap-3 p-3 border rounded-lg ${
                      isDisabled ? 'bg-muted/50' : 'hover:bg-muted/50'
                    }`}
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={(checked) => {
                        if (!isDisabled) {
                          updateOption(option.key as keyof ExportOptions, checked);
                        }
                      }}
                      disabled={isDisabled}
                      className="mt-0.5"
                    />
                    <div className="flex items-start gap-3 flex-1">
                      <OptionIcon className={`w-4 h-4 mt-0.5 ${
                        isDisabled ? 'text-muted-foreground' : 'text-foreground'
                      }`} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Label className={`cursor-pointer ${
                            isDisabled ? 'text-muted-foreground' : ''
                          }`}>
                            {option.label}
                          </Label>
                          {option.required && (
                            <Badge variant="secondary" className="text-xs">
                              Obrigatório
                            </Badge>
                          )}
                        </div>
                        <p className={`text-sm ${
                          isDisabled ? 'text-muted-foreground' : 'text-muted-foreground'
                        }`}>
                          {option.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Export Summary */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Resumo da Exportação</Label>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Board:</span>
                <span className="text-sm">{board.title}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Formato:</span>
                <span className="text-sm">{selectedFormat?.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Itens inclusos:</span>
                <span className="text-sm">
                  {Object.values(exportOptions).filter(v => v === true).length - 1} tipos de conteúdo
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1"
            disabled={isExporting}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleExport}
            className="flex-1"
            disabled={isExporting}
          >
            {isExporting ? (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2" />
                Exportando...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Exportar Board
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}