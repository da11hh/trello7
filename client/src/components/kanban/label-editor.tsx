import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Check, Plus, X, Pencil, Loader2 } from "lucide-react";

interface Label {
  id: string;
  name: string;
  color: string;
  boardId?: string;
  position?: number;
}

interface LabelEditorProps {
  isOpen: boolean;
  onClose: () => void;
  boardId: string;
  cardId?: string; // If editing labels for a specific card
  onLabelToggle?: (labelId: string, isAssigned: boolean) => void;
}

const DEFAULT_COLORS = [
  { name: "Verde", value: "green" },
  { name: "Amarelo", value: "yellow" },
  { name: "Laranja", value: "orange" },
  { name: "Vermelho", value: "red" },
  { name: "Roxo", value: "purple" },
  { name: "Azul", value: "blue" },
  { name: "Azul Claro", value: "sky" },
  { name: "Lima", value: "lime" },
  { name: "Rosa", value: "pink" },
  { name: "Preto", value: "black" },
];

const getColorClasses = (color: string) => {
  const colorMap = {
    green: "bg-green-500 hover:bg-green-600",
    yellow: "bg-yellow-400 hover:bg-yellow-500",
    orange: "bg-orange-500 hover:bg-orange-600",
    red: "bg-red-500 hover:bg-red-600",
    purple: "bg-purple-500 hover:bg-purple-600",
    blue: "bg-blue-500 hover:bg-blue-600",
    sky: "bg-sky-500 hover:bg-sky-600",
    lime: "bg-lime-500 hover:bg-lime-600",
    pink: "bg-pink-500 hover:bg-pink-600",
    black: "bg-gray-800 hover:bg-gray-900",
  };
  return colorMap[color as keyof typeof colorMap] || colorMap.blue;
};

const getBadgeColorClasses = (color: string) => {
  const colorMap = {
    green: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    yellow: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    orange: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    red: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    purple: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
    blue: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    sky: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300",
    lime: "bg-lime-100 text-lime-800 dark:bg-lime-900 dark:text-lime-300",
    pink: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300",
    black: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300",
  };
  return colorMap[color as keyof typeof colorMap] || colorMap.blue;
};

export default function LabelEditor({
  isOpen,
  onClose,
  boardId,
  cardId,
  onLabelToggle,
}: LabelEditorProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("blue");
  const [editingLabel, setEditingLabel] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const queryClient = useQueryClient();

  // Fetch board labels
  const { data: boardLabels = [], isLoading } = useQuery({
    queryKey: [`/api/boards/${boardId}/labels`],
    queryFn: () => apiRequest("GET", `/api/boards/${boardId}/labels`),
    enabled: !!boardId && isOpen,
  });

  // Create label mutation
  const createLabelMutation = useMutation({
    mutationFn: (data: { name: string; color: string }) =>
      apiRequest("POST", `/api/boards/${boardId}/labels`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/labels`] });
      setNewLabelName("");
      setIsCreating(false);
    },
  });

  // Update label mutation
  const updateLabelMutation = useMutation({
    mutationFn: ({ labelId, data }: { labelId: string; data: { name?: string; color?: string } }) =>
      apiRequest("PATCH", `/api/labels/${labelId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/labels`] });
      setEditingLabel(null);
      setEditingName("");
    },
  });

  // Delete label mutation
  const deleteLabelMutation = useMutation({
    mutationFn: (labelId: string) =>
      apiRequest("DELETE", `/api/labels/${labelId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${boardId}/labels`] });
    },
  });

  const handleAddLabel = () => {
    if (newLabelName.trim()) {
      createLabelMutation.mutate({
        name: newLabelName.trim(),
        color: newLabelColor,
      });
    }
  };

  const handleRemoveLabel = (labelId: string) => {
    deleteLabelMutation.mutate(labelId);
  };

  const handleEditLabel = (label: Label) => {
    setEditingLabel(label.id);
    setEditingName(label.name);
  };

  const handleSaveEdit = (labelId: string) => {
    if (editingName.trim()) {
      updateLabelMutation.mutate({
        labelId,
        data: { name: editingName.trim() },
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (editingLabel) {
        handleSaveEdit(editingLabel);
      } else if (isCreating) {
        handleAddLabel();
      }
    } else if (e.key === "Escape") {
      setEditingLabel(null);
      setIsCreating(false);
      setEditingName("");
      setNewLabelName("");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Etiquetas</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="ml-2 text-sm text-muted-foreground">Carregando etiquetas...</span>
            </div>
          ) : (
            <>
              {/* Current Labels */}
              <div className="space-y-2">
                {boardLabels.map((label: Label) => (
                  <div key={label.id} className="flex items-center space-x-2 group">
                    <div
                      className={cn(
                        "w-8 h-6 rounded",
                        getColorClasses(label.color)
                      )}
                    />
                    {editingLabel === label.id ? (
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={handleKeyPress}
                        className="flex-1 h-8"
                        autoFocus
                      />
                    ) : (
                      <Badge 
                        variant="secondary"
                        className={cn("flex-1 justify-start cursor-pointer", getBadgeColorClasses(label.color))}
                        onClick={() => handleEditLabel(label)}
                      >
                        {label.name}
                      </Badge>
                    )}
                    <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {editingLabel === label.id ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="w-6 h-6 p-0"
                          onClick={() => handleSaveEdit(label.id)}
                        >
                          <Check className="w-3 h-3" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="w-6 h-6 p-0"
                          onClick={() => handleEditLabel(label)}
                        >
                          <Pencil className="w-3 h-3" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="w-6 h-6 p-0 text-destructive hover:text-destructive"
                        onClick={() => handleRemoveLabel(label.id)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Create New Label */}
              {isCreating ? (
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <div
                      className={cn(
                        "w-8 h-6 rounded",
                        getColorClasses(newLabelColor)
                      )}
                    />
                    <Input
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder="Nome da etiqueta"
                      className="flex-1"
                      autoFocus
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_COLORS.map((color) => (
                      <Button
                        key={color.value}
                        variant={newLabelColor === color.value ? "default" : "outline"}
                        size="sm"
                        className={cn(
                          "w-8 h-8 p-0 rounded",
                          getColorClasses(color.value),
                          newLabelColor === color.value && "ring-2 ring-foreground"
                        )}
                        onClick={() => setNewLabelColor(color.value)}
                      />
                    ))}
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      onClick={handleAddLabel} 
                      disabled={!newLabelName.trim() || createLabelMutation.isPending}
                    >
                      {createLabelMutation.isPending ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        "Criar"
                      )}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => {
                        setIsCreating(false);
                        setNewLabelName("");
                      }}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setIsCreating(true)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Criar nova etiqueta
                </Button>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}