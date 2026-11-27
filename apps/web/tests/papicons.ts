// Stand-in for @getpapillon/papicons in tests: its ESM build uses
// extensionless imports that Node cannot load. Icons render nothing.
// Every icon used by a tested component is listed here.
const Icon = () => null

export {
  Icon as ArrowDown,
  Icon as ArrowLeft,
  Icon as ArrowRight,
  Icon as ArrowUp,
  Icon as Check,
  Icon as ChevronDown,
  Icon as Clock,
  Icon as ColorTheme,
  Icon as Cross,
  Icon as Crown,
  Icon as Gears,
  Icon as Globe,
  Icon as Home,
  Icon as Link,
  Icon as List,
  Icon as Lock,
  Icon as Logout,
  Icon as Menu,
  Icon as Minus,
  Icon as Moon,
  Icon as Play,
  Icon as Plus,
  Icon as Sparkles,
  Icon as Sun,
  Icon as User,
}
