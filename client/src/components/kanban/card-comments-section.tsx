import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  MessageSquare,
  Send,
  Activity,
  Edit3,
  Trash2,
  Calendar,
  User,
  Tag,
  Archive,
  Copy,
  Move,
  UserPlus,
  UserMinus,
  CheckSquare,
  Paperclip,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface Comment {
  id: string;
  cardId: string;
  userId: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
}

interface Activity {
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

interface CardCommentsSectionProps {
  cardId: string;
  boardId?: string;
}

const activityIcons = {
  createCard: Activity,
  updateCard: Edit3,
  moveCard: Move,
  copyCard: Copy,
  archiveCard: Archive,
  addMember: UserPlus,
  removeMember: UserMinus,
  addLabel: Tag,
  removeLabel: Tag,
  addComment: MessageSquare,
  addAttachment: Paperclip,
  addChecklist: CheckSquare,
  updateChecklist: CheckSquare,
  default: Activity,
};

const activityColors = {
  createCard: "text-green-600",
  updateCard: "text-blue-600",
  moveCard: "text-purple-600",
  copyCard: "text-blue-600",
  archiveCard: "text-orange-600",
  addMember: "text-green-600",
  removeMember: "text-red-600",
  addLabel: "text-yellow-600",
  removeLabel: "text-gray-600",
  addComment: "text-blue-600",
  addAttachment: "text-purple-600",
  addChecklist: "text-indigo-600",
  updateChecklist: "text-indigo-600",
  default: "text-gray-600",
};

export default function CardCommentsSection({ cardId, boardId }: CardCommentsSectionProps) {
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showActivities, setShowActivities] = useState(true);
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch comments
  const { data: comments = [], isLoading: commentsLoading } = useQuery({
    queryKey: [`/api/cards/${cardId}/comments`],
    queryFn: () => apiRequest("GET", `/api/cards/${cardId}/comments`),
    enabled: !!cardId,
  });

  // Fetch activities
  const { data: activities = [], isLoading: activitiesLoading } = useQuery({
    queryKey: [`/api/cards/${cardId}/activities`],
    queryFn: () => apiRequest("GET", `/api/cards/${cardId}/activities`),
    enabled: !!cardId && showActivities,
  });

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest("POST", `/api/cards/${cardId}/comments`, {
        content: content.trim(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries([`/api/cards/${cardId}/comments`]);
      queryClient.invalidateQueries([`/api/cards/${cardId}/activities`]);
      setNewComment("");
      toast({
        title: "Comentário adicionado",
        description: "Seu comentário foi adicionado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao adicionar comentário",
        description: error.message || "Ocorreu um erro inesperado.",
        variant: "destructive",
      });
    },
  });

  // Update comment mutation
  const updateCommentMutation = useMutation({
    mutationFn: async ({ commentId, content }: { commentId: string; content: string }) => {
      return apiRequest("PUT", `/api/comments/${commentId}`, {
        content: content.trim(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries([`/api/cards/${cardId}/comments`]);
      setEditingComment(null);
      setEditContent("");
      toast({
        title: "Comentário atualizado",
        description: "Seu comentário foi atualizado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar comentário",
        description: error.message || "Ocorreu um erro inesperado.",
        variant: "destructive",
      });
    },
  });

  // Delete comment mutation
  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      return apiRequest("DELETE", `/api/comments/${commentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries([`/api/cards/${cardId}/comments`]);
      toast({
        title: "Comentário excluído",
        description: "O comentário foi excluído com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir comentário",
        description: error.message || "Ocorreu um erro inesperado.",
        variant: "destructive",
      });
    },
  });

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    setIsSubmitting(true);
    try {
      await addCommentMutation.mutateAsync(newComment);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmitComment();
    }
  };

  const handleEditComment = (comment: Comment) => {
    setEditingComment(comment.id);
    setEditContent(comment.content);
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim() || !editingComment) return;

    try {
      await updateCommentMutation.mutateAsync({
        commentId: editingComment,
        content: editContent,
      });
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (window.confirm("Tem certeza que deseja excluir este comentário?")) {
      try {
        await deleteCommentMutation.mutateAsync(commentId);
      } catch (error) {
        // Error handled by mutation
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingComment(null);
    setEditContent("");
  };

  // Combine and sort comments and activities by date
  const combinedItems = [
    ...comments.map((comment: Comment) => ({
      ...comment,
      type: 'comment' as const,
    })),
    ...(showActivities ? activities.map((activity: Activity) => ({
      ...activity,
      type: 'activity' as const,
    })) : []),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const getActivityIcon = (activityType: string) => {
    return activityIcons[activityType as keyof typeof activityIcons] || activityIcons.default;
  };

  const getActivityColor = (activityType: string) => {
    return activityColors[activityType as keyof typeof activityColors] || activityColors.default;
  };

  if (commentsLoading || (showActivities && activitiesLoading)) {
    return (
      <div className="text-center py-4">
        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toggle Activities */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4" />
          <span className="text-sm font-medium">
            {comments.length} comentário{comments.length !== 1 ? 's' : ''}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowActivities(!showActivities)}
          className="text-xs"
        >
          <Activity className="w-3 h-3 mr-1" />
          {showActivities ? 'Ocultar' : 'Mostrar'} atividades
        </Button>
      </div>

      {/* Add Comment */}
      <div className="space-y-3">
        <Textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Escreva um comentário..."
          className="min-h-20 resize-none"
        />
        <div className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">
            Pressione Cmd+Enter para enviar
          </span>
          <Button
            onClick={handleSubmitComment}
            disabled={!newComment.trim() || isSubmitting}
            size="sm"
          >
            {isSubmitting ? (
              <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2" />
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            Comentar
          </Button>
        </div>
      </div>

      <Separator />

      {/* Comments and Activities List */}
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {combinedItems.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nenhum comentário ou atividade ainda</p>
          </div>
        ) : (
          combinedItems.map((item) => {
            if (item.type === 'comment') {
              const comment = item as Comment & { type: 'comment' };
              const isEditing = editingComment === comment.id;

              return (
                <div key={`comment-${comment.id}`} className="flex gap-3">
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarImage src={comment.user?.avatar} />
                    <AvatarFallback className="text-xs">
                      {comment.user?.name?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        {comment.user?.name || 'Usuário desconhecido'}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(comment.createdAt), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </span>
                      {comment.updatedAt && comment.updatedAt !== comment.createdAt && (
                        <span className="text-xs text-muted-foreground">(editado)</span>
                      )}
                    </div>
                    
                    {isEditing ? (
                      <div className="space-y-2">
                        <Textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="min-h-20 resize-none"
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleSaveEdit}>
                            Salvar
                          </Button>
                          <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-muted rounded-lg p-3 group">
                        <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                        <div className="flex gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditComment(comment)}
                            className="h-6 px-2 text-xs"
                          >
                            <Edit3 className="w-3 h-3 mr-1" />
                            Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Excluir
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            } else {
              const activity = item as Activity & { type: 'activity' };
              const ActivityIcon = getActivityIcon(activity.type);
              const iconColor = getActivityColor(activity.type);

              return (
                <div key={`activity-${activity.id}`} className="flex gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-muted ${iconColor}`}>
                    <ActivityIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        {activity.user?.name || 'Sistema'}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(activity.createdAt), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{activity.description}</p>
                  </div>
                </div>
              );
            }
          })
        )}
      </div>
    </div>
  );
}