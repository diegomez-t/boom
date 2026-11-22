// Stand-in for @getpapillon/papicons in tests: its ESM build uses
// extensionless imports that Node cannot load. Icons render nothing.
// Every icon used by a tested component is listed here.
const Icon = () => null

export { Icon as Cross }
