import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

type Section = 'overview' | 'finsight' | 'reports' | 'market' | 'news' | 'upload' | 'reconciliation' | 'subscription' | 'settings';

interface AppShellProps {
  children: React.ReactNode;
  activeSection: Section;
  onSectionChange: (section: Section) => void;
}

const navigationItems = [
  { 
    id: 'overview', 
    label: '控制台', 
    icon: 'fas fa-chart-pie',
    description: '财务概览和关键指标',
    shortcut: '⌘+1'
  },
  { 
    id: 'finsight', 
    label: 'FinSight AI', 
    icon: 'fas fa-brain',
    description: 'PDF财报AI深度分析',
    shortcut: '⌘+F',
    badge: 'NEW'
  },
  { 
    id: 'reports', 
    label: '财报分析', 
    icon: 'fas fa-file-chart-line',
    description: 'AI智能财报解读',
    shortcut: '⌘+2'
  },
  { 
    id: 'market', 
    label: '市场数据', 
    icon: 'fas fa-chart-candlestick',
    description: '实时行情和技术分析',
    shortcut: '⌘+3'
  },
  { 
    id: 'news', 
    label: '财经资讯', 
    icon: 'fas fa-newspaper',
    description: '全球财经新闻聚合',
    shortcut: '⌘+4'
  },
  { 
    id: 'upload', 
    label: '文档处理', 
    icon: 'fas fa-cloud-upload',
    description: '智能文档上传分析',
    shortcut: '⌘+U'
  },
  { 
    id: 'reconciliation', 
    label: '自动对账', 
    icon: 'fas fa-scale-balanced',
    description: '智能交易匹配',
    shortcut: '⌘+R'
  },
  { 
    id: 'subscription', 
    label: '订阅管理', 
    icon: 'fas fa-crown',
    description: '计划和账单管理',
    shortcut: '⌘+S'
  },
  { 
    id: 'settings', 
    label: '系统设置', 
    icon: 'fas fa-gear',
    description: '偏好和配置',
    shortcut: '⌘+,'
  },
] as const;

const sectionTitles = {
  overview: '财务控制台',
  finsight: 'FinSight AI 财报分析',
  reports: '财报智能分析',
  market: '市场数据中心',
  news: '全球财经资讯',
  upload: '智能文档处理',
  reconciliation: '自动对账中心',
  subscription: '订阅服务管理',
  settings: '系统设置中心',
} as const;

const sectionDescriptions = {
  overview: '全面掌控您的财务状况，智能洞察驱动决策',
  finsight: '上传PDF财报，获得8000+字专业AI分析报告',
  reports: '深度解读财务报表，AI助力投资分析',
  market: '实时市场数据，专业技术分析工具',
  news: '全球财经资讯，第一时间掌握市场动态',
  upload: '智能文档处理，AI自动提取关键信息',
  reconciliation: '自动化对账流程，精确匹配交易记录',
  subscription: '灵活的订阅方案，满足不同业务需求',
  settings: '个性化配置，优化平台使用体验',
} as const;

const Sidebar = ({ activeSection, onSectionChange }: { 
  activeSection: Section; 
  onSectionChange: (section: Section) => void;
}) => {
  const { user } = useAuth();

  const handleLogout = () => {
    // Use fetch for logout to handle response properly
    fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    }).then(() => {
      // Invalidate auth cache and redirect
      window.location.href = "/login";
    }).catch(() => {
      // Fallback to redirect even if logout fails
      window.location.href = "/login";  
    });
  };

  return (
    <aside className="fixed inset-y-0 left-0 w-72 bg-sidebar border-r border-sidebar-border flex flex-col">
      {/* Logo and Brand */}
      <div className="flex items-center space-x-4 p-6 border-b border-sidebar-border">
        <div className="relative">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center shadow-lg">
            <i className="fas fa-chart-line text-white text-lg"></i>
          </div>
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full border-2 border-sidebar"></div>
        </div>
        <div>
          <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            FinSight AI
          </span>
          <div className="text-xs text-sidebar-foreground/60 font-medium">
            Enterprise Platform
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <div className="text-xs font-semibold text-sidebar-foreground/60 uppercase tracking-wider mb-4 px-3">
          主要功能
        </div>
        
        {navigationItems.slice(0, 4).map((item) => (
          <button
            key={item.id}
            onClick={() => onSectionChange(item.id as Section)}
            data-testid={`nav-${item.id}`}
            className={cn(
              "w-full group flex items-center space-x-3 px-3 py-3 rounded-xl transition-all duration-200 text-left",
              "hover:bg-sidebar-accent hover:shadow-sm hover:scale-[1.02]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              activeSection === item.id
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-md scale-[1.02] border border-primary/20"
                : "text-sidebar-foreground hover:text-sidebar-accent-foreground"
            )}
          >
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
              activeSection === item.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-sidebar-accent/50 group-hover:bg-sidebar-accent"
            )}>
              <i className={`${item.icon} text-sm`}></i>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm flex items-center gap-2">
                {item.label}
                {(item as any).badge && (
                  <Badge variant="secondary" className="text-xs px-2 py-0.5">
                    {(item as any).badge}
                  </Badge>
                )}
              </div>
              <div className="text-xs text-sidebar-foreground/60 truncate">
                {item.description}
              </div>
            </div>
            {activeSection === item.id && (
              <div className="w-2 h-2 bg-primary rounded-full"></div>
            )}
          </button>
        ))}

        <div className="text-xs font-semibold text-sidebar-foreground/60 uppercase tracking-wider mb-4 px-3 pt-6">
          管理工具
        </div>
        
        {navigationItems.slice(4).map((item) => (
          <button
            key={item.id}
            onClick={() => onSectionChange(item.id as Section)}
            data-testid={`nav-${item.id}`}
            className={cn(
              "w-full group flex items-center space-x-3 px-3 py-3 rounded-xl transition-all duration-200 text-left",
              "hover:bg-sidebar-accent hover:shadow-sm hover:scale-[1.02]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              activeSection === item.id
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-md scale-[1.02] border border-primary/20"
                : "text-sidebar-foreground hover:text-sidebar-accent-foreground"
            )}
          >
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
              activeSection === item.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-sidebar-accent/50 group-hover:bg-sidebar-accent"
            )}>
              <i className={`${item.icon} text-sm`}></i>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm flex items-center gap-2">
                {item.label}
                {(item as any).badge && (
                  <Badge variant="secondary" className="text-xs px-2 py-0.5">
                    {(item as any).badge}
                  </Badge>
                )}
              </div>
              <div className="text-xs text-sidebar-foreground/60 truncate">
                {item.description}
              </div>
            </div>
            {activeSection === item.id && (
              <div className="w-2 h-2 bg-primary rounded-full"></div>
            )}
          </button>
        ))}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center space-x-3 p-3 bg-sidebar-accent rounded-xl">
          <Avatar className="w-10 h-10 border-2 border-primary/20">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-semibold">
                {user?.firstName?.[0] || user?.email?.[0] || 'U'}
              </span>
            </div>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-sidebar-accent-foreground truncate">
              {user?.firstName && user?.lastName 
                ? `${user.firstName} ${user.lastName}`
                : user?.email || 'User'
              }
            </div>
            <div className="flex items-center space-x-2">
              <div className="text-xs text-sidebar-foreground/60 truncate">
                {user?.email}
              </div>
              {user?.subscriptionStatus === 'active' && (
                <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                  Pro
                </Badge>
              )}
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            data-testid="button-logout"
            className="p-2 h-8 w-8 text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
          >
            <i className="fas fa-sign-out-alt text-xs"></i>
          </Button>
        </div>
      </div>
    </aside>
  );
};

const TopBar = ({ activeSection, onSectionChange }: { 
  activeSection: Section; 
  onSectionChange: (section: Section) => void;
}) => {
  const [commandOpen, setCommandOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const handleCommand = (command: string) => {
    const item = navigationItems.find(item => 
      item.id === command || 
      item.label.toLowerCase().includes(command.toLowerCase())
    );
    if (item) {
      onSectionChange(item.id as Section);
      setCommandOpen(false);
      setSearchValue('');
    }
  };

  return (
    <header className="h-16 bg-card/50 backdrop-blur-xl border-b border-border flex items-center justify-between px-6 sticky top-0 z-50">
      {/* Breadcrumb and Title */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <i className="fas fa-home"></i>
          <span>/</span>
          <span className="text-foreground font-medium">
            {sectionTitles[activeSection]}
          </span>
        </div>
      </div>

      {/* Search and Actions */}
      <div className="flex items-center space-x-4">
        {/* Global Search/Command Palette */}
        <Popover open={commandOpen} onOpenChange={setCommandOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-64 justify-start text-sm text-muted-foreground"
              data-testid="button-search"
            >
              <i className="fas fa-search mr-2"></i>
              搜索功能或文档...
              <div className="ml-auto">
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                  ⌘K
                </kbd>
              </div>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="start">
            <Command>
              <CommandInput 
                placeholder="搜索功能..." 
                value={searchValue}
                onValueChange={setSearchValue}
              />
              <CommandList>
                <CommandEmpty>没有找到相关功能</CommandEmpty>
                <CommandGroup heading="主要功能">
                  {navigationItems.slice(0, 4).map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => handleCommand(item.id)}
                      className="flex items-center space-x-3"
                    >
                      <i className={`${item.icon} text-sm`}></i>
                      <div>
                        <div className="font-medium">{item.label}</div>
                        <div className="text-xs text-muted-foreground">
                          {item.description}
                        </div>
                      </div>
                      <div className="ml-auto">
                        <kbd className="text-xs">{item.shortcut}</kbd>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandGroup heading="管理工具">
                  {navigationItems.slice(4).map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => handleCommand(item.id)}
                      className="flex items-center space-x-3"
                    >
                      <i className={`${item.icon} text-sm`}></i>
                      <div>
                        <div className="font-medium">{item.label}</div>
                        <div className="text-xs text-muted-foreground">
                          {item.description}
                        </div>
                      </div>
                      <div className="ml-auto">
                        <kbd className="text-xs">{item.shortcut}</kbd>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {/* Quick Actions */}
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            className="relative p-2"
            data-testid="button-notifications"
          >
            <i className="fas fa-bell"></i>
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-destructive rounded-full"></span>
          </Button>
          
          <Button
            onClick={() => onSectionChange('upload')}
            size="sm"
            className="bg-primary hover:bg-primary/90"
            data-testid="button-upload-header"
          >
            <i className="fas fa-plus mr-2"></i>
            上传文档
          </Button>
        </div>
      </div>
    </header>
  );
};

const PageHeader = ({ activeSection }: { activeSection: Section }) => {
  return (
    <div className="mb-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            {sectionTitles[activeSection]}
          </h1>
          <p className="text-muted-foreground text-lg">
            {sectionDescriptions[activeSection]}
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="text-right">
            <div className="text-sm font-medium">实时数据</div>
            <div className="text-xs text-muted-foreground">
              {new Date().toLocaleTimeString('zh-CN')}
            </div>
          </div>
          <div className="w-2 h-2 bg-accent rounded-full animate-pulse"></div>
        </div>
      </div>
    </div>
  );
};

export default function EnterpriseAppShell({ children, activeSection, onSectionChange }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar activeSection={activeSection} onSectionChange={onSectionChange} />
      
      {/* Main Content */}
      <div className="ml-72">
        <TopBar activeSection={activeSection} onSectionChange={onSectionChange} />
        
        <main className="max-w-7xl mx-auto px-6 py-8">
          <PageHeader activeSection={activeSection} />
          <div className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}