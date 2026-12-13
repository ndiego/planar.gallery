<?php
// Run with WP-CLI eval-file on the local Odyssey fixture.
defined( 'WP_CLI' ) && WP_CLI || exit;
$ability = wp_get_ability( 'planar/list-artworks' );
$check = static function ( $result, $message ) {
    if ( ! $result ) {
        WP_CLI::error( $message );
    }
};
$check( $ability, 'Catalog ability missing.' );
wp_set_current_user( 0 );
$check( is_wp_error( $ability->execute( [] ) ), 'Anonymous catalog access allowed.' );
$editors = get_users( [ 'role' => 'administrator', 'number' => 1 ] );
wp_set_current_user( $editors[0]->ID );
$result = $ability->execute( [ 'collection' => 'odyssey' ] );
$check( ! is_wp_error( $result ), is_wp_error( $result ) ? $result->get_error_message() : '' );
$check( 5 === $result['total'] && 5 === count( $result['artworks'] ), 'Expected all five artworks.' );
foreach ( $result['artworks'] as $work ) {
    $check( 2 === count( $work['image'] ) && isset( $work['isBasedOn']['creator']['name'] ), 'Incomplete work.' );
}
$page = $ability->execute( [ 'page' => 2, 'per_page' => 2 ] );
$check( $page['artworks'] === array_slice( $result['artworks'], 2, 2 ), 'Unexpected pagination.' );
$check( 0 === $ability->execute( [ 'collection' => 'missing' ] )['total'], 'Invalid collection widened the search.' );
$check( is_wp_error( $ability->execute( [ 'per_page' => 26 ] ) ), 'Page size limit ignored.' );
WP_CLI::success( 'Catalog permissions, credits, renditions, collection filtering and pagination verified.' );

$types = apply_filters( 'jetpack_sitemap_post_types', [ 'post', 'page' ] );
$check( in_array( 'planar_artwork', $types, true ), 'Artworks missing from Jetpack sitemap.' );
$urls = apply_filters( 'jetpack_page_sitemap_other_urls', [] );
$check( [ home_url( '/collections/odyssey/' ) ] === $urls, 'Expected exactly one collection URL.' );
WP_CLI::success( 'Jetpack artwork and collection sitemap hooks verified.' );
