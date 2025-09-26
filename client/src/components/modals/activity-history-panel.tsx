import { useState } from "react";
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
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Activity,
  Search,
  Filter,
  Calendar,
  User,
  FileText,
  Archive,
  Copy,
  Move,
  Plus,
  Edit3,
  Trash2,
  Users,
  Tag,
  MessageSquare,
  Paperclip,
  CheckSquare,
  Clock,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Board } from "@/types";

interface ActivityItem {
  id: string;
  type: string;
  description: string;
  entityType: string;
  entityId: string;
  userId: string;
  metadata?: any;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
}

interface ActivityHistoryPanelProps {
  board: Board;
  isOpen: boolean;
  onClose: () => void;
}

const activityIcons = {
  // Board activities
  createBoard: Plus,
  updateBoard: Edit3,
  deleteBoard: Trash2,
  closeBoard: Archive,
  reopenBoard: Archive,
  copyBoard: Copy,
  addMemberToBoard: Users,
  removeMemberFromBoard: Users,
  updateMemberRole: Users,

  // List activities
  createList: Plus,
  updateList: Edit3,
  deleteList: Trash2,
  archiveList: Archive,
  unarchiveList: Archive,
  copyList: Copy,
  moveList: Move,

  // Card activities
  createCard: Plus,
  updateCard: Edit3,
  deleteCard: Trash2,
  moveCard: Move,
  repositionCard: Move,
  archiveCard: Archive,
  unarchiveCard: Archive,
  copyCard: Copy,
  
  // Card details
  addLabel: Tag,
  removeLabel: Tag,
  addMember: User,
  removeMember: User,
  addComment: MessageSquare,
  addAttachment: Paperclip,
  addChecklist: CheckSquare,
  updateChecklist: CheckSquare,
  
  // Default
  default: Activity,
};

const activityColors = {
  // Board activities
  createBoard: "text-green-600",
  updateBoard: "text-blue-600",
  deleteBoard: "text-red-600",
  closeBoard: "text-orange-600",
  reopenBoard: "text-green-600",
  copyBoard: "text-blue-600",
  addMemberToBoard: "text-green-600",
  removeMemberFromBoard: "text-red-600",
  updateMemberRole: "text-blue-600",

  // List activities
  createList: "text-green-600",
  updateList: "text-blue-600",
  deleteList: "text-red-600",
  archiveList: "text-orange-600",
  unarchiveList: "text-green-600",
  copyList: "text-blue-600",
  moveList: "text-purple-600",

  // Card activities
  createCard: "text-green-600",
  updateCard: "text-blue-600",
  deleteCard: "text-red-600",
  moveCard: "text-purple-600",
  repositionCard: "text-purple-600",
  archiveCard: "text-orange-600",
  unarchiveCard: "text-green-600",
  copyCard: "text-blue-600",
  
  // Card details
  addLabel: "text-yellow-600",
  removeLabel: "text-gray-600",
  addMember: "text-green-600",
  removeMember: "text-red-600",
  addComment: "text-blue-600",
  addAttachment: "text-purple-600",
  addChecklist: "text-indigo-600",
  updateChecklist: "text-indigo-600",
  
  // Default
  default: "text-gray-600",
};

export default function ActivityHistoryPanel({
  board,
  isOpen,
  onClose,
}: ActivityHistoryPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterUser, setFilterUser] = useState<string>("all");

  // Fetch activities
  const { data: activities = [], isLoading } = useQuery({
    queryKey: [`/api/boards/${board.id}/activities`],
    queryFn: () => apiRequest("GET", `/api/boards/${board.id}/activities`),
    enabled: isOpen,
  });

  // Fetch board members for filter
  const { data: boardMembers = [] } = useQuery({
    queryKey: [`/api/boards/${board.id}/members`],
    queryFn: () => apiRequest("GET", `/api/boards/${board.id}/members`),
    enabled: isOpen,
  });

  // Filter activities
  const filteredActivities = activities.filter((activity: ActivityItem) => {
    // Search filter
    if (searchTerm && !activity.description.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }

    // Type filter
    if (filterType !== "all") {
      if (filterType === "board" && !activity.type.includes("Board")) return false;
      if (filterType === "list" && !activity.type.includes("List")) return false;
      if (filterType === "card" && !activity.type.includes("Card")) return false;
      if (filterType === "member" && !activity.type.includes("Member")) return false;
    }

    // User filter
    if (filterUser !== "all" && activity.userId !== filterUser) {
      return false;
    }

    return true;
  });

  const getActivityIcon = (type: string) => {
    return activityIcons[type as keyof typeof activityIcons] || activityIcons.default;
  };

  const getActivityColor = (type: string) => {
    return activityColors[type as keyof typeof activityColors] || activityColors.default;
  };

  const groupActivitiesByDate = (activities: ActivityItem[]) => {
    const groups: { [key: string]: ActivityItem[] } = {};
    
    activities.forEach(activity => {
      const date = new Date(activity.createdAt);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      let groupKey: string;
      if (date.toDateString() === today.toDateString()) {
        groupKey = "Hoje";
      } else if (date.toDateString() === yesterday.toDateString()) {
        groupKey = "Ontem";
      } else {
        groupKey = date.toLocaleDateString("pt-BR", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });
      }
      
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(activity);
    });
    
    return groups;
  };

  const activityGroups = groupActivitiesByDate(filteredActivities);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Histórico de Atividades
          </DialogTitle>
        </DialogHeader>

        {/* Filters */}
        <div className="space-y-4 pb-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Buscar atividades..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex gap-3">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Tipo de atividade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as atividades</SelectItem>
                <SelectItem value="board">Board</SelectItem>
                <SelectItem value="list">Listas</SelectItem>
                <SelectItem value="card">Cartões</SelectItem>
                <SelectItem value="member">Membros</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterUser} onValueChange={setFilterUser}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Usuário" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os usuários</SelectItem>
                {boardMembers.map((member: any) => (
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
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {filteredActivities.length} atividade{filteredActivities.length !== 1 ? 's' : ''}
            </span>
            {(searchTerm || filterType !== "all" || filterUser !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setFilterType("all");
                  setFilterUser("all");
                }}
              >
                Limpar filtros
              </Button>
            )}
          </div>
        </div>

        {/* Activities List */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
              Carregando atividades...
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
              {searchTerm || filterType !== "all" || filterUser !== "all" 
                ? "Nenhuma atividade encontrada com os filtros atuais."
                : "Nenhuma atividade registrada ainda."
              }
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(activityGroups).map(([date, activities]) => (
                <div key={date} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <h3 className="font-medium text-sm">{date}</h3>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  <div className="space-y-3">
                    {activities.map((activity) => {
                      const ActivityIcon = getActivityIcon(activity.type);
                      const iconColor = getActivityColor(activity.type);
                      const member = boardMembers.find((m: any) => m.userId === activity.userId);

                      return (
                        <div
                          key={activity.id}
                          className="flex items-start gap-3 p-3 hover:bg-muted/50 rounded-lg"
                        >
                          <div className={`p-1.5 rounded-full bg-muted ${iconColor}`}>
                            <ActivityIcon className="w-3 h-3" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Avatar className="w-5 h-5">
                                <AvatarImage src={member?.user.avatar} />
                                <AvatarFallback className="text-xs">
                                  {member?.user.name.charAt(0) || '?'}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium text-sm">
                                {member?.user.name || 'Usuário desconhecido'}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {activity.entityType}
                              </Badge>
                            </div>

                            <p className="text-sm text-muted-foreground mb-1">
                              {activity.description}
                            </p>

                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {formatDistanceToNow(new Date(activity.createdAt), {
                                addSuffix: true,
                                locale: ptBR,
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}