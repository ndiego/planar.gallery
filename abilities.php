<?php
namespace PlanarGallery;

defined( 'ABSPATH' ) || exit;

// Only expose published, unprotected works visible in the gallery. Use the
// same capability check for REST, MCP adapters and direct execution.
add_action( 'wp_abilities_api_init', static function () {
    wp_register_ability( 'planar/list-artworks', [
        'label' => 'List Planar Gallery artworks',
        'description' => 'Read published prints, their collection, plane, source credit, AI models, captions and rendition download links. Filter by collection slug if needed.',
        'category' => 'site',
        'input_schema' => [
            'type' => 'object', 'additionalProperties' => false,
            'properties' => [
                'collection' => [ 'type' => 'string', 'minLength' => 1, 'description' => 'Collection slug, for example odyssey.' ],
                'page' => [ 'type' => 'integer', 'minimum' => 1, 'default' => 1 ],
                'per_page' => [ 'type' => 'integer', 'minimum' => 1, 'maximum' => 25, 'default' => 10 ],
            ],
        ],
        'output_schema' => [
            'type' => 'object', 'required' => [ 'total', 'artworks' ],
            'properties' => [
                'total' => [ 'type' => 'integer' ],
                'artworks' => [ 'type' => 'array', 'items' => [ 'type' => 'object' ] ],
            ],
        ],
        'permission_callback' => static fn () => current_user_can( 'edit_posts' ),
        'execute_callback' => __NAMESPACE__ . '\list_artworks',
        'meta' => [
            'public' => true, 'show_in_rest' => true, 'mcp' => [ 'public' => true ],
            'annotations' => [ 'readonly' => true, 'destructive' => false, 'idempotent' => true ],
        ],
    ] );
} );

function list_artworks( $input = [] ) {
    $term_id = 0;
    if ( isset( $input['collection'] ) ) {
        $term = get_term_by( 'slug', $input['collection'], COLLECTION );
        if ( ! $term ) {
            return [ 'total' => 0, 'artworks' => [] ];
        }
        $term_id = $term->term_id;
    }
    $works = catalog( $term_id );
    $limit = $input['per_page'] ?? 10;
    $page = $input['page'] ?? 1;
    $items = $page <= ceil( count( $works ) / $limit ) ? array_slice( $works, ( $page - 1 ) * $limit, $limit ) : [];
    return [ 'total' => count( $works ), 'artworks' => array_map( __NAMESPACE__ . '\artwork_schema', $items ) ];
}
