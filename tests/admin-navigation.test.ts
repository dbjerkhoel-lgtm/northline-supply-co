import test from "node:test";
import assert from "node:assert/strict";
import { team } from "../app/demo-data";
import { canListAdminPage } from "../app/admin-navigation";

test("owner and manager retain every existing process, including management", () => {
  for (const member of team.slice(0,2)) {
    for (const path of ["/admin/management/cost-settings", "/admin/counts", "/admin/cms", "/admin/labels"]) assert.equal(canListAdminPage(member,path),true);
  }
});

test("floor process lists follow each associate's existing work permissions", () => {
  for (const member of team.filter(m=>["Receiver","Picker/Packer"].includes(m.role))) {
    assert.equal(canListAdminPage(member,"/admin/work-queue"),true);
    assert.equal(canListAdminPage(member,"/admin/receiving"),member.role==="Receiver");
    assert.equal(canListAdminPage(member,"/admin/fulfillment"),member.role==="Picker/Packer");
    assert.equal(canListAdminPage(member,"/admin/monitors/inventory"),false);
    assert.equal(canListAdminPage(member,"/admin/team"),false);
    assert.equal(canListAdminPage({...member,status:"Invited"},"/admin/work-queue"),false);
    assert.equal(canListAdminPage({...member,permissions:{}},"/admin/work-queue"),false);
  }
});

test("controller and viewer lists expose inventory and authorized reporting", () => {
  for (const role of ["Inventory Controller","Viewer"]) {
    const member=team.find(m=>m.role===role)!;
    for (const path of ["/admin/buckets","/admin/counts","/admin/reports","/admin/monitors/inventory"]) assert.equal(canListAdminPage(member,path),true);
    for (const path of ["/admin/team","/admin/cms","/admin/settings","/admin/management/costs"]) assert.equal(canListAdminPage(member,path),false);
    assert.equal(canListAdminPage(member,"/admin/purchasing"),role==="Inventory Controller");
  }
});
