<?php

namespace ErnestDefoe\Homecoming\Tests\integration;

use ErnestDefoe\Homecoming\PageBuilderBlocks;
use ErnestDefoe\Homecoming\Tests\integration\Fixtures\StubPageBuilderBlock;
use ErnestDefoe\Homecoming\Widget;
use Flarum\Testing\integration\TestCase;
use PHPUnit\Framework\Attributes\Test;

/**
 * An enabled Page Builder without the ErnestDefoe\ extender (absent, the old Linkrobins\
 * namespace, a dev-main checkout composer's conflict cannot see) must get no blocks, never a
 * fatal: mailwright.email answered 500 on every request with Homecoming 1.1.4 (2026-12-18).
 */
class PageBuilderBlocksTest extends TestCase
{
    #[Test]
    public function no_blocks_when_page_builder_is_absent(): void
    {
        $this->assertFalse(class_exists('ErnestDefoe\\PageBuilder\\Extend\\PageBuilderBlock'), 'Page Builder is not a dev dependency');
        $this->assertSame([], PageBuilderBlocks::extenders());
    }

    #[Test]
    public function no_blocks_when_page_builder_has_the_old_namespace(): void
    {
        require_once __DIR__.'/Fixtures/OldNamespacePageBuilder.php';
        $this->assertTrue(class_exists('Linkrobins\\PageBuilder\\Extend\\PageBuilderBlock'));

        $this->assertSame([], PageBuilderBlocks::extenders());
    }

    #[Test]
    public function the_three_blocks_when_the_extender_exists(): void
    {
        $blocks = array_map(fn (StubPageBuilderBlock $e) => $e->block, PageBuilderBlocks::extenders(StubPageBuilderBlock::class));

        $this->assertSame([Widget\WelcomeStripBlock::class, Widget\StatsCardBlock::class, Widget\CompactCardBlock::class], $blocks);
    }

    #[Test]
    public function the_forum_boots_with_homecoming_and_no_page_builder(): void
    {
        $this->extension('ernestdefoe-homecoming');

        $this->assertSame(200, $this->send($this->request('GET', '/api'))->getStatusCode());
    }
}
