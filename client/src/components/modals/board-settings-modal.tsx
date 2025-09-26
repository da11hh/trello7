import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Settings,
  Archive,
  Download,
  Users,
  Palette,
  Copy,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import type { Board } from "@/types";

interface BoardSettingsModalProps {
  board: Board;
  isOpen: boolean;
  onClose: () => void;
  onOpenMemberManagement?: () => void;
  onOpenExportModal?: () => void;
}

export default function BoardSettingsModal({
  board,
  isOpen,
  onClose,
  onOpenMemberManagement,
  onOpenExportModal,
}: BoardSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'permissions' | 'archive'>('general');
  const [title, setTitle] = useState(board.title);
  const [description, setDescription] = useState(board.description || "");
  const [isArchiving, setIsArchiving] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Update board mutation
  const updateBoardMutation = useMutation({
    mutationFn: async (data: { title?: string; description?: string }) => {
      return apiRequest("PUT", `/api/boards/${board.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${board.id}`] });
      toast({
        title: "Board atualizado",
        description: "As configurações do board foram salvas com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar board",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Archive board mutation
  const archiveBoardMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/boards/${board.id}/close`, { closed: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${board.id}`] });
      toast({
        title: "Board arquivado",
        description: "O board foi arquivado com sucesso.",
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro ao arquivar board",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Copy board mutation
  const copyBoardMutation = useMutation({
    mutationFn: async (data: { title?: string; keepCards?: boolean }) => {
      return apiRequest("POST", `/api/boards/${board.id}/copy`, data);
    },
    onSuccess: (newBoard) => {
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${board.workspaceId}/boards`] });
      toast({
        title: "Board copiado",
        description: `O board foi copiado como "${newBoard.title}".`,
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao copiar board",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (title.trim() !== board.title || description !== (board.description || "")) {
      updateBoardMutation.mutate({
        title: title.trim() || board.title,
        description: description.trim(),
      });
    }
  };

  const handleCopyBoard = () => {
    copyBoardMutation.mutate({
      title: `${board.title} (Cópia)`,
      keepCards: true,
    });
  };

  const handleArchiveBoard = () => {
    setIsArchiving(true);
    archiveBoardMutation.mutate();
  };

  const tabs = [
    { id: 'general', label: 'Geral', icon: Settings },
    { id: 'permissions', label: 'Permissões', icon: Users },
    { id: 'archive', label: 'Arquivar', icon: Archive },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configurações do Board
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-48 border-r pr-4">
            <nav className="space-y-1">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id as any)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors ${
                    activeTab === id
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-muted'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 pl-6 overflow-y-auto">
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="board-title">Nome do Board</Label>
                    <Input
                      id="board-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Digite o nome do board..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="board-description">Descrição</Label>
                    <Textarea
                      id="board-description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Adicione uma descrição para o board..."
                      rows={3}
                    />
                  </div>

                  <Button
                    onClick={handleSave}
                    disabled={updateBoardMutation.isPending}
                    className="w-fit"
                  >
                    {updateBoardMutation.isPending ? "Salvando..." : "Salvar Alterações"}
                  </Button>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Ações do Board</h3>
                  
                  <div className="space-y-3">
                    <Button
                      onClick={onOpenMemberManagement}
                      variant="outline"
                      className="w-full justify-start"
                    >
                      <Users className="w-4 h-4 mr-2" />
                      Gerenciar Membros
                    </Button>

                    <Button
                      onClick={onOpenExportModal}
                      variant="outline"
                      className="w-full justify-start"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Exportar Board
                    </Button>

                    <Button
                      onClick={handleCopyBoard}
                      variant="outline"
                      className="w-full justify-start"
                      disabled={copyBoardMutation.isPending}
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      {copyBoardMutation.isPending ? "Copiando..." : "Copiar Board"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'permissions' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium mb-4">Configurações de Permissão</h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    Gerencie quem pode acessar e editar este board.
                  </p>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Board Público</Label>
                        <p className="text-sm text-muted-foreground">
                          Permite que qualquer pessoa com o link visualize o board
                        </p>
                      </div>
                      <Switch disabled />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Permitir Comentários</Label>
                        <p className="text-sm text-muted-foreground">
                          Membros podem adicionar comentários aos cartões
                        </p>
                      </div>
                      <Switch defaultChecked />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Permitir Convites</Label>
                        <p className="text-sm text-muted-foreground">
                          Membros podem convidar outras pessoas para o board
                        </p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </div>

                <Separator />

                <Button
                  onClick={onOpenMemberManagement}
                  className="w-full"
                >
                  <Users className="w-4 h-4 mr-2" />
                  Gerenciar Membros do Board
                </Button>
              </div>
            )}

            {activeTab === 'archive' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-destructive mb-4">
                    Zona de Perigo
                  </h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    Estas ações são irreversíveis. Proceda com cuidado.
                  </p>

                  {!showArchiveConfirm ? (
                    <div className="space-y-4">
                      <div className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start gap-3">
                          <Archive className="w-5 h-5 text-orange-500 mt-0.5" />
                          <div className="flex-1">
                            <h4 className="font-medium">Arquivar Board</h4>
                            <p className="text-sm text-muted-foreground">
                              Remove o board da visualização ativa. Pode ser restaurado posteriormente.
                            </p>
                          </div>
                        </div>
                        <Button
                          onClick={() => setShowArchiveConfirm(true)}
                          variant="outline"
                          className="w-full border-orange-200 text-orange-700 hover:bg-orange-50"
                        >
                          <Archive className="w-4 h-4 mr-2" />
                          Arquivar Board
                        </Button>
                      </div>

                      <div className="border border-destructive/20 rounded-lg p-4 space-y-3">
                        <div className="flex items-start gap-3">
                          <Trash2 className="w-5 h-5 text-destructive mt-0.5" />
                          <div className="flex-1">
                            <h4 className="font-medium text-destructive">Excluir Board</h4>
                            <p className="text-sm text-muted-foreground">
                              Remove permanentemente o board e todos os seus dados. Esta ação não pode ser desfeita.
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="destructive"
                          className="w-full"
                          disabled
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Excluir Board (Em breve)
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-orange-200 rounded-lg p-6 space-y-4">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="w-6 h-6 text-orange-500" />
                        <h4 className="font-medium text-orange-700">
                          Confirmar Arquivamento
                        </h4>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        Tem certeza que deseja arquivar o board "{board.title}"? 
                        O board será removido da visualização ativa, mas poderá ser restaurado posteriormente.
                      </p>

                      <div className="flex gap-3">
                        <Button
                          onClick={handleArchiveBoard}
                          disabled={isArchiving}
                          className="flex-1 bg-orange-600 hover:bg-orange-700"
                        >
                          {isArchiving ? "Arquivando..." : "Sim, Arquivar"}
                        </Button>
                        <Button
                          onClick={() => setShowArchiveConfirm(false)}
                          variant="outline"
                          className="flex-1"
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}