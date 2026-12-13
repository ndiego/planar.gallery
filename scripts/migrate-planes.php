<?php
// One-time upgrade for existing Studio installs. Leave legacy values available for rollback.
defined( 'WP_CLI' ) && WP_CLI || exit;
if ( ! is_object_in_taxonomy( 'planar_artwork', 'planar_plane' ) ) {
    WP_CLI::error( 'Activate the updated Planar Collection plugin first.' );
}
$ids = get_posts( [
    'post_type' => 'planar_artwork', 'post_status' => 'any',
    'posts_per_page' => -1, 'fields' => 'ids', 'meta_key' => 'pg_plane',
] );
$migrated = 0;
foreach ( $ids as $id ) {
    $name = trim( get_post_meta( $id, 'pg_plane', true ) );
    if ( '' === $name || has_term( '', 'planar_plane', $id ) ) {
        continue;
    }
    $result = wp_set_object_terms( $id, [ $name ], 'planar_plane', true );
    if ( is_wp_error( $result ) ) {
        WP_CLI::error( $result->get_error_message() );
    }
    if ( ! has_term( $name, 'planar_plane', $id ) ) {
        WP_CLI::error( "Could not verify the plane for artwork $id." );
    }
    ++$migrated;
}
WP_CLI::success( "Assigned planes to $migrated artworks." );
