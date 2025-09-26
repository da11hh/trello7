import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Separator } from "@/components/ui/separator";
import {
  Search,
  Filter,
  Users,
  Calendar as CalendarIcon,
  Tag,
  CheckSquare,
  X,
  Save,
  Trash2,
  Star,
  Clock,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Board, BoardCard } from "@/types";

interface SearchFilters {
  keyword: string;
  labels: string[];
  members: string[];
  dueDateRange: {
    from?: Date;
    to?: Date;
  };
  createdRange: {
    from?: Date;
    to?: Date;
  };
  completed?: boolean;
  archived?: boolean;
  hasAttachments?: boolean;
  hasComments?: boolean;
  hasChecklist?: boolean;
}

interface SavedFilter {
  id: string;
  name: string;
  filters: SearchFilters;
  isFavorite: boolean;
}

interface AdvancedSearchModalProps {
  board: Board;
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: SearchFilters) => void;
}

export default function AdvancedSearchModal({
  board,
  isOpen,
  onClose,
  onApplyFilters,
}: AdvancedSearchModalProps) {
  const [filters, setFilters] = useState<SearchFilters>({
    keyword: "",
    labels: [],
    members: [],
    dueDateRange: {},
    createdRange: {},
  });
  
  const [searchResults, setSearchResults] = useState<BoardCard[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
  const [saveFilterName, setSaveFilterName] = useState("");
  const [showSaveFilter, setShowSaveFilter] = useState(false);

  // Fetch board labels and members for filters
  const { data: boardLabels = [] } = useQuery({
    queryKey: [`/api/boards/${board.id}/labels`],
    queryFn: () => apiRequest("GET", `/api/boards/${board.id}/labels`),
  });

  const { data: boardMembers = [] } = useQuery({
    queryKey: [`/api/boards/${board.id}/members`],
    queryFn: () => apiRequest("GET", `/api/boards/${board.id}/members`),
  });

  // Search function
  const performSearch = async () => {
    setIsSearching(true);
    try {
      const searchParams = new URLSearchParams();
      
      if (filters.keyword) searchParams.append('q', filters.keyword);
      if (filters.labels.length > 0) searchParams.append('labels', filters.labels.join(','));
      if (filters.members.length > 0) searchParams.append('members', filters.members.join(','));
      if (filters.dueDateRange.from) searchParams.append('dueDateFrom', filters.dueDateRange.from.toISOString());
      if (filters.dueDateRange.to) searchParams.append('dueDateTo', filters.dueDateRange.to.toISOString());
      if (filters.completed !== undefined) searchParams.append('completed', filters.completed.toString());
      if (filters.archived !== undefined) searchParams.append('archived', filters.archived.toString());

      const results = await apiRequest("GET", `/api/boards/${board.id}/search?${searchParams.toString()}`);
      setSearchResults(results.cards || []);
    } catch (error) {
      console.error("Error performing search:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Auto-search on filter changes
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (isOpen) {
        performSearch();
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [filters, isOpen]);

  const handleAddLabel = (labelId: string) => {
    if (!filters.labels.includes(labelId)) {
      setFilters(prev => ({
        ...prev,
        labels: [...prev.labels, labelId]
      }));
    }
  };

  const handleRemoveLabel = (labelId: string) => {
    setFilters(prev => ({
      ...prev,
      labels: prev.labels.filter(id => id !== labelId)
    }));
  };

  const handleAddMember = (memberId: string) => {
    if (!filters.members.includes(memberId)) {
      setFilters(prev => ({
        ...prev,
        members: [...prev.members, memberId]
      }));
    }
  };

  const handleRemoveMember = (memberId: string) => {
    setFilters(prev => ({
      ...prev,
      members: prev.members.filter(id => id !== memberId)
    }));
  };

  const handleSaveFilter = () => {
    if (!saveFilterName.trim()) return;

    const newFilter: SavedFilter = {
      id: Date.now().toString(),
      name: saveFilterName.trim(),
      filters: { ...filters },
      isFavorite: false,
    };

    setSavedFilters(prev => [...prev, newFilter]);
    setSaveFilterName("");
    setShowSaveFilter(false);
  };

  const handleLoadFilter = (savedFilter: SavedFilter) => {
    setFilters(savedFilter.filters);
  };

  const handleApplyAndClose = () => {
    onApplyFilters(filters);
    onClose();
  };

  const clearAllFilters = () => {
    setFilters({
      keyword: "",
      labels: [],
      members: [],
      dueDateRange: {},
      createdRange: {},
    });
  };

  const getLabelById = (id: string) => boardLabels.find((label: any) => label.id === id);
  const getMemberById = (id: string) => boardMembers.find((member: any) => member.userId === id || member.id === id);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Busca Avançada
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-1 gap-6 overflow-hidden">
          {/* Filters Panel */}
          <div className="w-80 border-r pr-6 overflow-y-auto">
            <div className="space-y-6">
              {/* Keyword Search */}
              <div className="space-y-2">
                <Label>Buscar por texto</Label>
                <Input
                  placeholder="Digite palavras-chave..."
                  value={filters.keyword}
                  onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
                />
              </div>

              {/* Labels Filter */}
              <div className="space-y-2">
                <Label>Etiquetas</Label>
                <Select onValueChange={handleAddLabel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Adicionar etiqueta" />
                  </SelectTrigger>
                  <SelectContent>
                    {boardLabels
                      .filter((label: any) => !filters.labels.includes(label.id))
                      .map((label: any) => (
                        <SelectItem key={label.id} value={label.id}>
                          <div className="flex items-center gap-2">
                            <div 
                              className={`w-3 h-3 rounded-full bg-${label.color}-500`}
                            />
                            {label.name}
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                
                {filters.labels.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {filters.labels.map(labelId => {
                      const label = getLabelById(labelId);
                      return label ? (
                        <Badge
                          key={labelId}
                          variant="secondary"
                          className="gap-1"
                        >
                          <div className={`w-2 h-2 rounded-full bg-${label.color}-500`} />
                          {label.name}
                          <button
                            onClick={() => handleRemoveLabel(labelId)}
                            className="ml-1 hover:bg-muted rounded"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ) : null;
                    })}
                  </div>
                )}
              </div>

              {/* Members Filter */}
              <div className="space-y-2">
                <Label>Membros</Label>
                <Select onValueChange={handleAddMember}>
                  <SelectTrigger>
                    <SelectValue placeholder="Adicionar membro" />
                  </SelectTrigger>
                  <SelectContent>
                    {boardMembers
                      .filter((member: any) => !filters.members.includes(member.userId))
                      .map((member: any) => (
                        <SelectItem key={member.userId} value={member.userId}>
                          <div className="flex items-center gap-2">
                            <Avatar className="w-5 h-5">
                              <AvatarImage src={member.user.avatar} />
                              <AvatarFallback className="text-xs">
                                {member.user.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            {member.user.name}
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>

                {filters.members.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {filters.members.map(memberId => {
                      const member = getMemberById(memberId);
                      return member ? (
                        <Badge
                          key={memberId}
                          variant="secondary"
                          className="gap-1"
                        >
                          <Avatar className="w-4 h-4">
                            <AvatarImage src={member.user.avatar} />
                            <AvatarFallback className="text-xs">
                              {member.user.name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          {member.user.name}
                          <button
                            onClick={() => handleRemoveMember(memberId)}
                            className="ml-1 hover:bg-muted rounded"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ) : null;
                    })}
                  </div>
                )}
              </div>

              {/* Status Filters */}
              <div className="space-y-2">
                <Label>Status</Label>
                <div className="space-y-2">
                  <Select 
                    value={filters.completed?.toString() || "all"} 
                    onValueChange={(value) => setFilters(prev => ({ 
                      ...prev, 
                      completed: value === "all" ? undefined : value === "true" 
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os cartões</SelectItem>
                      <SelectItem value="true">Apenas completos</SelectItem>
                      <SelectItem value="false">Apenas incompletos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Due Date Filter */}
              <div className="space-y-2">
                <Label>Data de vencimento</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm">
                        <CalendarIcon className="w-4 h-4 mr-1" />
                        {filters.dueDateRange.from ? format(filters.dueDateRange.from, "dd/MM") : "De"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={filters.dueDateRange.from}
                        onSelect={(date) => setFilters(prev => ({
                          ...prev,
                          dueDateRange: { ...prev.dueDateRange, from: date }
                        }))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>

                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm">
                        <CalendarIcon className="w-4 h-4 mr-1" />
                        {filters.dueDateRange.to ? format(filters.dueDateRange.to, "dd/MM") : "Até"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={filters.dueDateRange.to}
                        onSelect={(date) => setFilters(prev => ({
                          ...prev,
                          dueDateRange: { ...prev.dueDateRange, to: date }
                        }))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <Separator />

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button
                  onClick={handleApplyAndClose}
                  className="w-full"
                >
                  Aplicar Filtros
                </Button>
                
                <Button
                  onClick={clearAllFilters}
                  variant="outline"
                  className="w-full"
                >
                  Limpar Filtros
                </Button>

                {!showSaveFilter ? (
                  <Button
                    onClick={() => setShowSaveFilter(true)}
                    variant="ghost"
                    className="w-full"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Salvar Filtro
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Input
                      placeholder="Nome do filtro..."
                      value={saveFilterName}
                      onChange={(e) => setSaveFilterName(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={handleSaveFilter}
                        size="sm"
                        className="flex-1"
                      >
                        Salvar
                      </Button>
                      <Button
                        onClick={() => {
                          setShowSaveFilter(false);
                          setSaveFilterName("");
                        }}
                        variant="ghost"
                        size="sm"
                        className="flex-1"
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Results Panel */}
          <div className="flex-1 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">
                  Resultados {isSearching ? "(Buscando...)" : `(${searchResults.length})`}
                </h3>
              </div>

              {isSearching ? (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                  Buscando cartões...
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  Nenhum cartão encontrado com os filtros atuais.
                </div>
              ) : (
                <div className="h-full overflow-y-auto">
                  <div className="space-y-2">
                    {searchResults.map((card) => (
                      <div
                        key={card.id}
                        className="border rounded-lg p-3 hover:bg-muted/50 cursor-pointer"
                      >
                        <div className="font-medium mb-1">{card.title}</div>
                        {card.description && (
                          <div className="text-sm text-muted-foreground mb-2 line-clamp-2">
                            {card.description}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {card.dueDate && (
                            <Badge variant="outline" className="gap-1">
                              <CalendarIcon className="w-3 h-3" />
                              {format(new Date(card.dueDate), "dd/MM/yyyy")}
                            </Badge>
                          )}
                          {card.labels && Array.isArray(card.labels) && card.labels.length > 0 && (
                            <div className="flex gap-1">
                              {card.labels.slice(0, 3).map((label: any, index: number) => (
                                <div
                                  key={index}
                                  className={`w-3 h-3 rounded-full bg-${label.color}-500`}
                                />
                              ))}
                              {card.labels.length > 3 && (
                                <div className="text-xs">+{card.labels.length - 3}</div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}