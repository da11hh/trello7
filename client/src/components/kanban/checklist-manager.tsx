import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import { 
  CheckSquare, 
  Square, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  X, 
  GripVertical 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import type { Checklist, ChecklistItem } from "@shared/types";

interface ChecklistManagerProps {
  cardId: string;
  boardId?: string;
}

interface ChecklistWithItems extends Checklist {
  items: ChecklistItem[];
  progress: {
    completed: number;
    total: number;
  };
}

export default function ChecklistManager({ cardId, boardId }: ChecklistManagerProps) {
  const [isAddingChecklist, setIsAddingChecklist] = useState(false);
  const [newChecklistTitle, setNewChecklistTitle] = useState("");
  const [editingChecklist, setEditingChecklist] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [newItemTitles, setNewItemTitles] = useState<{ [checklistId: string]: string }>({});
  
  const queryClient = useQueryClient();

  // Fetch checklists with items and progress
  const { data: checklists = [], isLoading } = useQuery({
    queryKey: [`/api/cards/${cardId}/checklists`],
    queryFn: () => apiRequest("GET", `/api/cards/${cardId}/checklists`),
    enabled: !!cardId,
  });

  // Create checklist mutation
  const createChecklistMutation = useMutation({
    mutationFn: (title: string) => 
      apiRequest("POST", `/api/cards/${cardId}/checklists`, { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/checklists`] });
      setIsAddingChecklist(false);
      setNewChecklistTitle("");
    },
  });

  // Update checklist mutation
  const updateChecklistMutation = useMutation({
    mutationFn: ({ checklistId, title }: { checklistId: string; title: string }) =>
      apiRequest("PATCH", `/api/checklists/${checklistId}`, { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/checklists`] });
      setEditingChecklist(null);
    },
  });

  // Delete checklist mutation
  const deleteChecklistMutation = useMutation({
    mutationFn: (checklistId: string) =>
      apiRequest("DELETE", `/api/checklists/${checklistId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/checklists`] });
    },
  });

  // Create item mutation
  const createItemMutation = useMutation({
    mutationFn: ({ checklistId, title }: { checklistId: string; title: string }) =>
      apiRequest("POST", `/api/checklists/${checklistId}/items`, { title }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/checklists`] });
      setNewItemTitles(prev => ({
        ...prev,
        [variables.checklistId]: ""
      }));
    },
  });

  // Update item mutation
  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, title, completed }: { itemId: string; title?: string; completed?: boolean }) =>
      apiRequest("PATCH", `/api/checklist-items/${itemId}`, { title, completed }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/checklists`] });
      setEditingItem(null);
    },
  });

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: (itemId: string) =>
      apiRequest("DELETE", `/api/checklist-items/${itemId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/checklists`] });
    },
  });

  // Reorder items mutation
  const reorderItemsMutation = useMutation({
    mutationFn: ({ checklistId, itemIds }: { checklistId: string; itemIds: string[] }) =>
      apiRequest("PUT", `/api/checklists/${checklistId}/items/reorder`, { itemIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/cards/${cardId}/checklists`] });
    },
  });

  const handleCreateChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (newChecklistTitle.trim()) {
      createChecklistMutation.mutate(newChecklistTitle.trim());
    }
  };

  const handleUpdateChecklist = (checklistId: string, title: string) => {
    if (title.trim()) {
      updateChecklistMutation.mutate({ checklistId, title: title.trim() });
    }
  };

  const handleCreateItem = (checklistId: string, e: React.FormEvent) => {
    e.preventDefault();
    const title = newItemTitles[checklistId]?.trim();
    if (title) {
      createItemMutation.mutate({ checklistId, title });
    }
  };

  const handleUpdateItemTitle = (itemId: string, title: string) => {
    if (title.trim()) {
      updateItemMutation.mutate({ itemId, title: title.trim() });
    }
  };

  const handleToggleItem = (itemId: string, completed: boolean) => {
    updateItemMutation.mutate({ itemId, completed });
  };

  const handleKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      action();
    } else if (e.key === "Escape") {
      setEditingChecklist(null);
      setEditingItem(null);
      setIsAddingChecklist(false);
      setNewChecklistTitle("");
    }
  };

  const handleDragEnd = (result: any) => {
    if (!result.destination) return;

    const { source, destination } = result;
    const checklistId = source.droppableId;
    
    const checklist = checklists.find((c: ChecklistWithItems) => c.id === checklistId);
    if (!checklist) return;

    const items = Array.from(checklist.items) as ChecklistItem[];
    const [movedItem] = items.splice(source.index, 1);
    items.splice(destination.index, 0, movedItem);

    const itemIds = items.map(item => item.id);
    reorderItemsMutation.mutate({ checklistId, itemIds });
  };

  const getProgressColor = (progress: { completed: number; total: number }) => {
    if (progress.total === 0) return "bg-gray-200";
    const percentage = (progress.completed / progress.total) * 100;
    if (percentage === 100) return "bg-green-500";
    if (percentage >= 50) return "bg-blue-500";
    return "bg-gray-400";
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-4 bg-gray-200 rounded animate-pulse" />
        <div className="h-20 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <CheckSquare className="w-5 h-5" />
          Checklists
        </h3>
        
        {!isAddingChecklist ? (
          <Button
            onClick={() => setIsAddingChecklist(true)}
            size="sm"
            variant="outline"
            className="text-sm"
          >
            <Plus className="w-4 h-4 mr-1" />
            Adicionar Checklist
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <form onSubmit={handleCreateChecklist} className="flex items-center gap-2">
              <Input
                value={newChecklistTitle}
                onChange={(e) => setNewChecklistTitle(e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, () => handleCreateChecklist(e))}
                placeholder="Título da checklist"
                className="text-sm h-8"
                autoFocus
              />
              <Button type="submit" size="sm" disabled={!newChecklistTitle.trim()}>
                <Save className="w-4 h-4" />
              </Button>
              <Button 
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setIsAddingChecklist(false);
                  setNewChecklistTitle("");
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </form>
          </div>
        )}
      </div>

      {checklists.length === 0 && !isAddingChecklist && (
        <div className="text-center py-8 text-muted-foreground">
          <CheckSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Nenhuma checklist ainda.</p>
          <p className="text-sm">Clique em "Adicionar Checklist" para começar.</p>
        </div>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="space-y-6">
          {checklists.map((checklist: ChecklistWithItems) => (
            <div key={checklist.id} className="border rounded-lg p-4 bg-card">
              <div className="flex items-center justify-between mb-3">
                {editingChecklist === checklist.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Input
                      defaultValue={checklist.title}
                      onBlur={(e) => handleUpdateChecklist(checklist.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleUpdateChecklist(checklist.id, e.currentTarget.value);
                        } else if (e.key === "Escape") {
                          setEditingChecklist(null);
                        }
                      }}
                      className="text-sm font-medium"
                      autoFocus
                    />
                  </div>
                ) : (
                  <h4 
                    className="font-medium cursor-pointer hover:bg-muted px-2 py-1 rounded flex-1"
                    onClick={() => setEditingChecklist(checklist.id)}
                  >
                    {checklist.title}
                  </h4>
                )}
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => deleteChecklistMutation.mutate(checklist.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                  <span>{checklist.progress.completed}/{checklist.progress.total}</span>
                  <span>
                    {checklist.progress.total > 0 
                      ? Math.round((checklist.progress.completed / checklist.progress.total) * 100) 
                      : 0}%
                  </span>
                </div>
                <Progress 
                  value={checklist.progress.total > 0 ? (checklist.progress.completed / checklist.progress.total) * 100 : 0}
                  className="h-2"
                />
              </div>

              {/* Checklist Items */}
              <Droppable droppableId={checklist.id}>
                {(provided) => (
                  <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                    {checklist.items.map((item, index) => (
                      <Draggable key={item.id} draggableId={item.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={cn(
                              "flex items-center gap-3 p-2 rounded group hover:bg-muted/50 transition-colors",
                              snapshot.isDragging && "shadow-lg bg-background border"
                            )}
                          >
                            <div {...provided.dragHandleProps}>
                              <GripVertical className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            
                            <Checkbox
                              checked={item.completed}
                              onCheckedChange={(checked) => handleToggleItem(item.id, !!checked)}
                              className="shrink-0"
                            />
                            
                            {editingItem === item.id ? (
                              <Input
                                defaultValue={item.title}
                                onBlur={(e) => handleUpdateItemTitle(item.id, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    handleUpdateItemTitle(item.id, e.currentTarget.value);
                                  } else if (e.key === "Escape") {
                                    setEditingItem(null);
                                  }
                                }}
                                className="text-sm flex-1"
                                autoFocus
                              />
                            ) : (
                              <span
                                className={cn(
                                  "flex-1 text-sm cursor-pointer py-1 px-2 rounded hover:bg-muted/70 transition-colors",
                                  item.completed && "line-through text-muted-foreground"
                                )}
                                onClick={() => setEditingItem(item.id)}
                              >
                                {item.title}
                              </span>
                            )}
                            
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteItemMutation.mutate(item.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

              {/* Add New Item */}
              <div className="mt-3">
                <form onSubmit={(e) => handleCreateItem(checklist.id, e)} className="flex items-center gap-2">
                  <Input
                    value={newItemTitles[checklist.id] || ""}
                    onChange={(e) => setNewItemTitles(prev => ({
                      ...prev,
                      [checklist.id]: e.target.value
                    }))}
                    placeholder="Adicionar item..."
                    className="text-sm flex-1"
                  />
                  {newItemTitles[checklist.id] && (
                    <Button type="submit" size="sm" disabled={!newItemTitles[checklist.id]?.trim()}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  )}
                </form>
              </div>
            </div>
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}