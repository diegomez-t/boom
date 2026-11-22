// Stand-in for @getpapillon/papicons in tests: its ESM build uses
// extensionless imports that Node cannot load. Icons render nothing.
// Every icon used by a tested component is listed here.
const Icon = () => null

export {
  Icon as ArrowDown,
  Icon as ArrowUp,
  Icon as ChevronDown,
  Icon as ColorTheme,
  Icon as Cross,
  Icon as Logout,
  Icon as Menu,
  Icon as Moon,
  Icon as Sparkles,
  Icon as Sun,
  Icon as User,
}
