import { Component, proxy, untrack, useEffect, useProps } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { _t } from "@web/core/l10n/translation";
import { useService } from "@web/core/utils/hooks";
import { BinaryField, binaryField, listBinaryField } from "@web/views/fields/binary/binary_field";

/**
 * Builds a plain tree from an XML element: tag name, attributes, own text and children.
 * The first two levels start expanded.
 */
function elementToNode(el, depth = 0) {
    const text = [...el.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE || n.nodeType === Node.CDATA_SECTION_NODE)
        .map((n) => n.nodeValue)
        .join("")
        .trim();
    return {
        name: el.nodeName,
        attrs: [...el.attributes].map((a) => ({ name: a.name, value: a.value })),
        text,
        children: [...el.children].map((child) => elementToNode(child, depth + 1)),
        expanded: depth < 2,
    };
}

export function parseXml(text) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (!doc.documentElement || doc.getElementsByTagName("parsererror").length) {
        return null;
    }
    return elementToNode(doc.documentElement);
}

function decodeBase64(data) {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
}

function setExpanded(node, expanded) {
    node.expanded = expanded;
    node.children.forEach((child) => setExpanded(child, expanded));
}

export class XmlTreeNode extends Component {
    static template = "widget_tree_view.XmlTreeNode";
    props = useProps();

    toggle() {
        this.props.node.expanded = !this.props.node.expanded;
    }
}
XmlTreeNode.components = { XmlTreeNode };

export class XmlTreeViewerField extends BinaryField {
    static template = "widget_tree_view.XmlTreeViewerField";
    static components = { ...BinaryField.components, XmlTreeNode };

    setup() {
        super.setup();
        this.notify = useService("notification");
        this.tree = proxy({ root: null, error: "", loading: false });
        this.loadId = 0;
        useEffect(() => {
            const value = this.props.record.data[this.props.name];
            const resId = this.props.record.resId;
            untrack(() => this.loadTree(value, resId));
        });
    }

    async loadTree(value, resId) {
        const loadId = ++this.loadId;
        if (!value) {
            Object.assign(this.tree, { root: null, error: "", loading: false });
            return;
        }
        this.tree.loading = true;
        let root = null;
        let error = "";
        try {
            let text;
            // the value is {filename, content, size}; content is missing when only the size was read
            if (value.content) {
                text = decodeBase64(value.content);
            } else if (resId) {
                const params = new URLSearchParams({
                    model: this.props.record.resModel,
                    id: resId,
                    field: this.props.name,
                });
                const response = await fetch(`/web/content?${params}`);
                if (!response.ok) {
                    throw new Error(response.statusText);
                }
                text = await response.text();
            }
            root = text ? parseXml(text) : null;
            if (text && !root) {
                error = _t("This file is not a valid XML file.");
            }
        } catch {
            error = _t("The XML file could not be loaded.");
        }
        if (loadId === this.loadId) {
            Object.assign(this.tree, { root, error, loading: false });
        }
    }

    update({ data, name }) {
        if (data && name && !/\.xml$/i.test(name)) {
            this.notify.add(_t("Only XML files (.xml) are allowed."), { type: "danger" });
            return;
        }
        return super.update({ data, name });
    }

    expandAll() {
        setExpanded(this.tree.root, true);
    }

    collapseAll() {
        setExpanded(this.tree.root, false);
        this.tree.root.expanded = true;
    }
}

export const xmlTreeViewerField = {
    ...binaryField,
    component: XmlTreeViewerField,
    displayName: _t("XML Tree Viewer"),
    extractProps: (args) => ({
        ...binaryField.extractProps(args),
        acceptedFileExtensions: args.options.accepted_file_extensions || ".xml",
    }),
};

registry.category("fields").add("treeviewer", xmlTreeViewerField);
// in list views, keep the regular file cell
registry.category("fields").add("list.treeviewer", listBinaryField);
