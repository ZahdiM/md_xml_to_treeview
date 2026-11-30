# Copyright 2017 - 2018 Modoolar <info@modoolar.com>
# License LGPLv3.0 or later (https://www.gnu.org/licenses/lgpl-3.0.en.html).
{
    "name": "XML to TreeViewer",
    "summary": "Upload an XML file in a binary field and browse it as a hierarchical tree on the form view",
    "description": """
        XML to TreeViewer
        =================
        Adds the "treeviewer" widget for binary fields in Odoo 19.
        Upload an XML file and its content is shown as a collapsible tree
        (tags, attributes and values) right on the form view.
    """,
    "author": "Mediod Consulting PVT Ltd",
    "maintainer": "Zahid Mehmood",
    "website": "https://mediodconsulting.odoo.com/",
    "category": "Tools",
    "version": "19.0.1.0.0",
    "license": "LGPL-3",
    "images": ["static/description/banner.png"],
    "depends": [
        "web",
    ],
    "assets": {
        "web.assets_backend": [
            "widget_tree_view/static/src/xml_tree_viewer/*",
        ],
    },
    "installable": True,
    "auto_install": False,
    "price": 39.00,
    "currency": "USD",
}
