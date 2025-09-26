import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Download,
  Trash2,
  Upload,
  File,
  FileText,
  Image,
  FileSpreadsheet,
  FileCode,
  Archive,
  X,
  Paperclip,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Attachment {
  id: string;
  filename: string;
  url: string;
  size: number;
  mimeType: string;
  entityType: string;
  entityId: string;
  uploadedById: string;
  createdAt: string;
}

interface AttachmentManagerProps {
  cardId: string;
  onClose?: () => void;
}

export default function AttachmentManager({ cardId, onClose }: AttachmentManagerProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch attachments for this card
  const { data: attachments = [], refetch } = useQuery({
    queryKey: [`/api/cards/${cardId}/attachments`],
    queryFn: () => apiRequest("GET", `/api/cards/${cardId}/attachments`),
    enabled: !!cardId,
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`/api/cards/${cardId}/attachments`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erro no upload");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/attachments`] });
      toast({
        title: "Sucesso",
        description: "Arquivo enviado com sucesso!",
      });
      setUploading(false);
      setUploadProgress(0);
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
      setUploading(false);
      setUploadProgress(0);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (attachmentId: string) =>
      apiRequest("DELETE", `/api/attachments/${attachmentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/attachments`] });
      toast({
        title: "Sucesso",
        description: "Anexo removido com sucesso!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro",
        description: "Erro ao remover anexo",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = useCallback(async (files: FileList | File[]) => {
    if (files.length === 0) return;

    const file = files[0] as File;
    
    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Erro",
        description: "Arquivo muito grande. Limite máximo: 10MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 100);

    try {
      await uploadMutation.mutateAsync(file);
      setUploadProgress(100);
    } finally {
      clearInterval(progressInterval);
    }
  }, [uploadMutation, toast]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files);
    }
  }, [handleFileUpload]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileUpload(e.target.files);
    }
  }, [handleFileUpload]);

  const handleDelete = useCallback((attachmentId: string) => {
    if (confirm("Tem certeza que deseja remover este anexo?")) {
      deleteMutation.mutate(attachmentId);
    }
  }, [deleteMutation]);

  const handleDownload = useCallback((attachment: Attachment) => {
    const link = document.createElement('a');
    link.href = attachment.url;
    link.download = attachment.filename;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) {
      return <Image className="h-4 w-4" />;
    } else if (mimeType.includes('pdf')) {
      return <FileText className="h-4 w-4 text-red-500" />;
    } else if (mimeType.includes('sheet') || mimeType.includes('excel')) {
      return <FileSpreadsheet className="h-4 w-4 text-green-500" />;
    } else if (mimeType.includes('zip') || mimeType.includes('compressed')) {
      return <Archive className="h-4 w-4 text-yellow-500" />;
    } else if (mimeType.includes('text') || mimeType.includes('json')) {
      return <FileCode className="h-4 w-4 text-blue-500" />;
    }
    return <File className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isImage = (mimeType: string) => mimeType.startsWith('image/');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Paperclip className="h-4 w-4" />
          <h3 className="text-sm font-medium">Anexos</h3>
          {attachments.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {attachments.length}
            </Badge>
          )}
        </div>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Upload Area */}
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
          isDragOver
            ? "border-primary bg-primary/10"
            : "border-gray-300 hover:border-gray-400",
          uploading && "opacity-50 pointer-events-none"
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
        <p className="text-sm text-gray-600 mb-2">
          Arraste arquivos aqui ou{" "}
          <label className="text-primary cursor-pointer hover:underline">
            clique para selecionar
            <input
              type="file"
              className="sr-only"
              onChange={handleFileInputChange}
              disabled={uploading}
            />
          </label>
        </p>
        <p className="text-xs text-gray-500">
          Tipos suportados: imagens, PDF, documentos, planilhas (máx. 10MB)
        </p>
      </div>

      {/* Upload Progress */}
      {uploading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Enviando arquivo...</span>
            <span>{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} className="h-2" />
        </div>
      )}

      {/* Attachments List */}
      {attachments.length > 0 && (
        <div className="space-y-3">
          <Separator />
          <div className="space-y-2">
            {attachments.map((attachment: Attachment) => (
              <div
                key={attachment.id}
                className="flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 group"
              >
                {/* File Icon or Image Preview */}
                <div className="flex-shrink-0">
                  {isImage(attachment.mimeType) ? (
                    <div className="w-12 h-12 rounded overflow-hidden border">
                      <img
                        src={attachment.url}
                        alt={attachment.filename}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded border flex items-center justify-center bg-gray-100">
                      {getFileIcon(attachment.mimeType)}
                    </div>
                  )}
                </div>

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium truncate">
                      {attachment.filename}
                    </p>
                    <Badge variant="outline" className="text-xs">
                      {formatFileSize(attachment.size)}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500">
                    {format(new Date(attachment.createdAt), "PPp", { locale: ptBR })}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDownload(attachment)}
                    className="h-8 w-8 p-0"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(attachment.id)}
                    className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {attachments.length === 0 && !uploading && (
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">Nenhum anexo adicionado ainda</p>
        </div>
      )}
    </div>
  );
}