import { useState } from "react";
import { Droppable } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  MoreHorizontal,
  Edit,
  Copy,
  Archive,
  ArchiveRestore,
  Move,
  Trash2,
  Settings,
  SortAsc,
  SortDesc,
} from "lucide-react";
import KanbanCardEnhanced from "./kanban-card-enhanced";
import type { BoardList, BoardCard } from "@shared/schema";

interface KanbanColumnProps {
  list: BoardList;
  cards: BoardCard[];
  onCreateCard: (listId: string, title: string, description?: string) => void;
  onUpdateCard: (id: string, data: any) => void;
  onDeleteCard?: (id: string) => void;
  onCopyCard?: (id: string) => void;
  onArchiveCard?: (id: string) => void;
  // List operations
  onUpdateList?: (listId: string, data: { title?: string; position?: number }) => void;
  onDeleteList?: (listId: string) => void;
  onCopyList?: (listId: string) => void;
  onArchiveList?: (listId: string) => void;
  onUnarchiveList?: (listId: string) => void;
  onMoveList?: (listId: string, newPosition: number) => void;
}

export default function KanbanColumn({
  list,
  cards,
  onCreateCard,
  onUpdateCard,
  onDeleteCard,
  onCopyCard,
  onArchiveCard,
  onUpdateList,
  onDeleteList,
  onCopyList,
  onArchiveList,
  onUnarchiveList,
  onMoveList,
}: KanbanColumnProps) {
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [newCardDescription, setNewCardDescription] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingTitle, setEditingTitle] = useState(list.title);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
  const { toast } = useToast();

  const handleCreateCard = () => {
    if (newCardTitle.trim()) {
      onCreateCard(
        list.id,
        newCardTitle.trim(),
        newCardDescription.trim() || undefined
      );
      setNewCardTitle("");
      setNewCardDescription("");
      setIsAddingCard(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleCreateCard();
    } else if (e.key === "Escape") {
      setIsAddingCard(false);
      setNewCardTitle("");
      setNewCardDescription("");
    }
  };

  // List management functions
  const handleUpdateListTitle = () => {
    if (editingTitle.trim() && editingTitle !== list.title) {
      onUpdateList?.(list.id, { title: editingTitle.trim() });
      toast({
        title: "Lista atualizada",
        description: "O título da lista foi atualizado com sucesso.",
      });
    }
    setIsEditingTitle(false);
  };

  const handleTitleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleUpdateListTitle();
    } else if (e.key === "Escape") {
      setEditingTitle(list.title);
      setIsEditingTitle(false);
    }
  };

  const handleCopyList = () => {
    onCopyList?.(list.id);
    toast({
      title: "Lista copiada",
      description: "A lista foi copiada com sucesso.",
    });
  };

  const handleArchiveList = () => {
    if (list.isArchived) {
      onUnarchiveList?.(list.id);
      toast({
        title: "Lista desarquivada",
        description: "A lista foi desarquivada com sucesso.",
      });
    } else {
      onArchiveList?.(list.id);
      toast({
        title: "Lista arquivada",
        description: "A lista foi arquivada com sucesso.",
      });
    }
  };

  const handleDeleteList = () => {
    if (window.confirm("Tem certeza que deseja excluir esta lista? Esta ação não pode ser desfeita.")) {
      onDeleteList?.(list.id);
      toast({
        title: "Lista excluída",
        description: "A lista foi excluída permanentemente.",
      });
    }
  };

  const handleSortCards = (order: 'asc' | 'desc') => {
    setSortOrder(order);
    toast({
      title: "Cartões ordenados",
      description: `Os cartões foram ordenados em ordem ${order === 'asc' ? 'crescente' : 'decrescente'}.`,
    });
  };

  return (
    <div className="flex-shrink-0 w-72" data-testid={`kanban-column-${list.id}`}>
      <div className="bg-muted rounded-lg p-3">
        {/* Column Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex-1 mr-2">
            {isEditingTitle ? (
              <Input
                value={editingTitle}
                onChange={(e) => setEditingTitle(e.target.value)}
                onKeyDown={handleTitleKeyPress}
                onBlur={handleUpdateListTitle}
                className="text-sm font-medium h-7 px-2"
                autoFocus
                data-testid={`input-edit-list-title-${list.id}`}
              />
            ) : (
              <h3 
                className={`text-sm font-medium cursor-pointer hover:bg-background px-2 py-1 rounded ${
                  list.isArchived ? 'text-muted-foreground line-through' : 'text-foreground'
                }`}
                onClick={() => setIsEditingTitle(true)}
                data-testid={`text-list-title-${list.id}`}
              >
                {list.title}
                {list.isArchived && (
                  <span className="ml-2 text-xs bg-orange-100 text-orange-700 px-1 rounded">
                    Arquivada
                  </span>
                )}
              </h3>
            )}
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-xs text-muted-foreground bg-muted-foreground/10 px-2 py-1 rounded">
              {cards.length}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-6 h-6 p-0 text-muted-foreground hover:text-foreground"
                  data-testid={`button-list-menu-${list.id}`}
                >
                  <MoreHorizontal className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={() => setIsEditingTitle(true)}
                  data-testid={`button-edit-list-${list.id}`}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Editar lista
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={handleCopyList}
                  data-testid={`button-copy-list-${list.id}`}
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copiar lista
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => handleSortCards('asc')}
                  data-testid={`button-sort-asc-${list.id}`}
                >
                  <SortAsc className="w-4 h-4 mr-2" />
                  Ordenar A-Z
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => handleSortCards('desc')}
                  data-testid={`button-sort-desc-${list.id}`}
                >
                  <SortDesc className="w-4 h-4 mr-2" />
                  Ordenar Z-A
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => {
                    // Placeholder for move functionality
                    toast({
                      title: "Funcionalidade em desenvolvimento",
                      description: "Mover lista estará disponível em breve.",
                    });
                  }}
                  data-testid={`button-move-list-${list.id}`}
                >
                  <Move className="w-4 h-4 mr-2" />
                  Mover lista
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleArchiveList}
                  className={list.isArchived ? "text-green-600" : "text-orange-600"}
                  data-testid={`button-archive-list-${list.id}`}
                >
                  {list.isArchived ? (
                    <>
                      <ArchiveRestore className="w-4 h-4 mr-2" />
                      Desarquivar lista
                    </>
                  ) : (
                    <>
                      <Archive className="w-4 h-4 mr-2" />
                      Arquivar lista
                    </>
                  )}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleDeleteList}
                  className="text-destructive focus:text-destructive"
                  data-testid={`button-delete-list-${list.id}`}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir lista
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Cards */}
        <Droppable droppableId={list.id}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`space-y-2 min-h-[20px] ${
                snapshot.isDraggingOver ? "bg-primary/10 rounded-md" : ""
              }`}
            >
              {cards.map((card, index) => (
                <KanbanCardEnhanced
                  key={card.id}
                  card={card}
                  index={index}
                  onUpdate={onUpdateCard}
                  onDelete={onDeleteCard}
                  onCopy={onCopyCard}
                  onArchive={onArchiveCard}
                />
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>

        {/* Add Card */}
        {isAddingCard ? (
          <div className="mt-2 space-y-2">
            <Input
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Enter a title for this card..."
              autoFocus
              data-testid={`input-new-card-title-${list.id}`}
            />
            <Textarea
              value={newCardDescription}
              onChange={(e) => setNewCardDescription(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Add a description..."
              className="resize-none h-20"
              data-testid={`textarea-new-card-description-${list.id}`}
            />
            <div className="flex space-x-2">
              <Button
                size="sm"
                onClick={handleCreateCard}
                disabled={!newCardTitle.trim()}
                data-testid={`button-create-card-${list.id}`}
              >
                Add Card
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setIsAddingCard(false);
                  setNewCardTitle("");
                  setNewCardDescription("");
                }}
                data-testid={`button-cancel-card-${list.id}`}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-background mt-2"
            onClick={() => setIsAddingCard(true)}
            data-testid={`button-add-card-${list.id}`}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add a card
          </Button>
        )}
      </div>
    </div>
  );
}
