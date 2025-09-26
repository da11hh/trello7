import { useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  Plus,
  Mail,
  Crown,
  Shield,
  User,
  Eye,
  MoreHorizontal,
  Trash2,
  UserPlus,
  Search,
} from "lucide-react";
import type { Board } from "@/types";

interface Member {
  id: string;
  userId: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  user: {
    id: string;
    email: string;
    name: string;
    avatar?: string;
  };
}

interface MemberManagementModalProps {
  board: Board;
  isOpen: boolean;
  onClose: () => void;
}

const roleIcons = {
  owner: Crown,
  admin: Shield,
  member: User,
  viewer: Eye,
};

const roleColors = {
  owner: "text-yellow-600",
  admin: "text-blue-600", 
  member: "text-green-600",
  viewer: "text-gray-600",
};

const roleLabels = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
  viewer: "Visualizador",
};

export default function MemberManagementModal({
  board,
  isOpen,
  onClose,
}: MemberManagementModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<'member' | 'admin' | 'viewer'>('member');
  const [isAddingMember, setIsAddingMember] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch board members
  const { data: members = [], isLoading } = useQuery({
    queryKey: [`/api/boards/${board.id}/members`],
    queryFn: () => apiRequest("GET", `/api/boards/${board.id}/members`),
  });

  // Add member mutation
  const addMemberMutation = useMutation({
    mutationFn: async (data: { userEmail: string; role: string }) => {
      return apiRequest("POST", `/api/boards/${board.id}/members`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${board.id}/members`] });
      setNewMemberEmail("");
      setNewMemberRole('member');
      setIsAddingMember(false);
      toast({
        title: "Membro adicionado",
        description: "O membro foi adicionado ao board com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao adicionar membro",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update member role mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: string }) => {
      return apiRequest("PUT", `/api/boards/${board.id}/members/${memberId}`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${board.id}/members`] });
      toast({
        title: "Função atualizada",
        description: "A função do membro foi atualizada com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar função",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Remove member mutation
  const removeMemberMutation = useMutation({
    mutationFn: async (memberId: string) => {
      return apiRequest("DELETE", `/api/boards/${board.id}/members/${memberId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/boards/${board.id}/members`] });
      toast({
        title: "Membro removido",
        description: "O membro foi removido do board com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao remover membro",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddMember = () => {
    if (!newMemberEmail.trim()) return;

    addMemberMutation.mutate({
      userEmail: newMemberEmail.trim(),
      role: newMemberRole,
    });
  };

  const handleUpdateRole = (memberId: string, newRole: string) => {
    updateRoleMutation.mutate({ memberId, role: newRole });
  };

  const handleRemoveMember = (memberId: string) => {
    if (confirm("Tem certeza que deseja remover este membro do board?")) {
      removeMemberMutation.mutate(memberId);
    }
  };

  const filteredMembers = members.filter((member: Member) =>
    member.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Membros do Board
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6">
          {/* Add new member section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Adicionar Membro</h3>
              {!isAddingMember && (
                <Button
                  onClick={() => setIsAddingMember(true)}
                  size="sm"
                  className="gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Adicionar
                </Button>
              )}
            </div>

            {isAddingMember && (
              <div className="border rounded-lg p-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="member-email">Email do membro</Label>
                  <Input
                    id="member-email"
                    type="email"
                    placeholder="Digite o email do novo membro..."
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Função</Label>
                  <Select value={newMemberRole} onValueChange={(value: any) => setNewMemberRole(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="viewer">
                        <div className="flex items-center gap-2">
                          <Eye className="w-4 h-4 text-gray-600" />
                          Visualizador
                        </div>
                      </SelectItem>
                      <SelectItem value="member">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-green-600" />
                          Membro
                        </div>
                      </SelectItem>
                      <SelectItem value="admin">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-blue-600" />
                          Administrador
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleAddMember}
                    disabled={!newMemberEmail.trim() || addMemberMutation.isPending}
                    className="flex-1"
                  >
                    {addMemberMutation.isPending ? "Adicionando..." : "Adicionar Membro"}
                  </Button>
                  <Button
                    onClick={() => {
                      setIsAddingMember(false);
                      setNewMemberEmail("");
                      setNewMemberRole('member');
                    }}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Members list */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">
                Membros ({members.length})
              </h3>
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Buscar membros..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Carregando membros...
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchTerm ? "Nenhum membro encontrado." : "Nenhum membro no board."}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredMembers.map((member: Member) => {
                  const RoleIcon = roleIcons[member.role];
                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={member.user.avatar} />
                          <AvatarFallback>
                            {member.user.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{member.user.name}</div>
                          <div className="text-sm text-muted-foreground flex items-center gap-2">
                            <Mail className="w-3 h-3" />
                            {member.user.email}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge variant="secondary" className="gap-1">
                          <RoleIcon className={`w-3 h-3 ${roleColors[member.role]}`} />
                          {roleLabels[member.role]}
                        </Badge>

                        {member.role !== 'owner' && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="p-1">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleUpdateRole(member.id, 'viewer')}
                                disabled={member.role === 'viewer'}
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Tornar Visualizador
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleUpdateRole(member.id, 'member')}
                                disabled={member.role === 'member'}
                              >
                                <User className="w-4 h-4 mr-2" />
                                Tornar Membro
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleUpdateRole(member.id, 'admin')}
                                disabled={member.role === 'admin'}
                              >
                                <Shield className="w-4 h-4 mr-2" />
                                Tornar Administrador
                              </DropdownMenuItem>
                              <Separator />
                              <DropdownMenuItem
                                onClick={() => handleRemoveMember(member.id)}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Remover do board
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}