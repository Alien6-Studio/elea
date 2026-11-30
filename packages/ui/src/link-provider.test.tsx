import "./test/dom.js";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Breadcrumb } from "./Breadcrumb.js";
import { Button } from "./Button.js";
import { LinkProvider } from "./LinkProvider.js";
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from "./Menu.js";
import { NavigationList } from "./NavigationList.js";
import { Pagination } from "./Pagination.js";

afterEach(cleanup);

const routed = ({ href, ...props }: { href: string }) => <a {...props} href={"/app" + href} data-router="provider" />;
const labels = { navigation: "Pages", previous: "Previous", next: "Next", page: "Page {page}" };

test("a provider gives every link below it the router renderer, and a render prop still wins", () => {
  render(
    <LinkProvider render={routed}>
      <Button href="/a">Open</Button>
      <Button href="/b" render={(link) => <a {...link} data-router="own" />}>Own</Button>
      <Breadcrumb label="Trail" overflowLabel="More" items={[{ id: "h", label: "Home", href: "/h" }, { id: "c", label: "Here" }]} />
      <Pagination page={2} pageCount={3} href={(n) => "/p/" + n} labels={labels} />
      <NavigationList items={[{ id: "n", label: "News", href: "/n" }]} />
      <MenuRoot>
        <MenuTrigger>{(props) => <button {...props}>Menu</button>}</MenuTrigger>
        <MenuContent label="Actions"><MenuItem href="/m">Account</MenuItem></MenuContent>
      </MenuRoot>
    </LinkProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  assert.equal(screen.getByRole("menuitem", { name: "Account" }).getAttribute("href"), "/app/m");
  assert.equal(screen.getByRole("link", { name: "Open" }).getAttribute("href"), "/app/a");
  assert.equal(screen.getByRole("link", { name: "Own" }).getAttribute("data-router"), "own");
  assert.equal(screen.getByRole("link", { name: "Home" }).getAttribute("href"), "/app/h");
  assert.equal(screen.getByRole("link", { name: "News" }).getAttribute("href"), "/app/n");
  assert.ok(document.querySelectorAll("[data-router=provider]").length >= 6);
});

test("without a provider the components render native anchors", () => {
  render(<Button href="/a">Open</Button>);
  assert.equal(screen.getByRole("link", { name: "Open" }).getAttribute("href"), "/a");
  assert.equal(screen.getByRole("link", { name: "Open" }).getAttribute("data-router"), null);
});
